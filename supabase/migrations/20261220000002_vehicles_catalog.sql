-- Tahap 3 (bagian 1): katalog unit & harga dari database.
-- Publik hanya membaca lewat get_public_vehicles() (tanpa plat/catatan internal); Owner mengelola lewat RLS.
create type public.vehicle_status as enum ('available', 'maintenance', 'inactive');
create type public.transmission_type as enum ('manual', 'automatic');

create table public.vehicles (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 80),
  plate text check (plate is null or char_length(plate) between 3 and 15),
  year integer check (year is null or year between 1990 and 2100),
  transmission public.transmission_type not null default 'manual',
  seats integer not null default 7 check (seats between 1 and 60),
  price_per_day integer not null check (price_per_day between 0 and 100000000),
  driver_price_per_day integer not null default 0 check (driver_price_per_day between 0 and 100000000),
  image_url text check (image_url is null or image_url ~ '^https://'),
  is_published boolean not null default false,
  status public.vehicle_status not null default 'available',
  sort_order integer not null default 0,
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index vehicles_plate_uq on public.vehicles (upper(plate)) where plate is not null;
create trigger vehicles_updated before update on public.vehicles
  for each row execute function public.set_updated_at();

alter table public.vehicles enable row level security;
revoke all on public.vehicles from anon, authenticated;
grant select, insert, update, delete on public.vehicles to authenticated;
create policy vehicles_admin_all on public.vehicles for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.bookings add column vehicle_id uuid references public.vehicles(id) on delete restrict;
create index bookings_vehicle_idx on public.bookings (vehicle_id);

-- Katalog publik: hanya unit tayang & tersedia; tanpa plat dan catatan.
create function public.get_public_vehicles() returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
    'id', v.id, 'name', v.name, 'seats', v.seats, 'transmission', v.transmission,
    'price_per_day', v.price_per_day, 'driver_price_per_day', v.driver_price_per_day, 'image_url', v.image_url
  ) order by v.sort_order, v.created_at), '[]'::jsonb)
  from public.vehicles v where v.is_published and v.status = 'available';
$$;
revoke execute on function public.get_public_vehicles() from public;
grant execute on function public.get_public_vehicles() to anon, authenticated;

-- Inquiry: unit dipilih lewat id; nama unit diambil dari database (bukan dari klien).
drop function public.submit_inquiry(text,text,text,date,date,text,text,text,jsonb);
create function public.submit_inquiry(
  p_name text, p_whatsapp text, p_vehicle text, p_start date, p_end date,
  p_service text, p_notes text default '', p_website text default '', p_source jsonb default '{}'::jsonb,
  p_vehicle_id uuid default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text; v_customer uuid; v_code text; v_today date; v_try int := 0;
begin
  if coalesce(p_website, '') <> '' then
    return 'BK-' || upper(substr(md5(random()::text), 1, 6));
  end if;

  v_today := (now() at time zone 'Asia/Jakarta')::date;
  p_name := btrim(coalesce(p_name, ''));
  p_vehicle := btrim(coalesce(p_vehicle, ''));
  p_notes := btrim(coalesce(p_notes, ''));

  if char_length(p_name) < 2 or char_length(p_name) > 100 then raise exception 'invalid_name' using errcode = '22023'; end if;
  v_phone := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
  if v_phone like '0%' then v_phone := '62' || substr(v_phone, 2);
  elsif v_phone like '8%' then v_phone := '62' || v_phone; end if;
  if v_phone !~ '^628[0-9]{7,12}$' then raise exception 'invalid_phone' using errcode = '22023'; end if;

  if p_vehicle_id is not null then
    select v.name into p_vehicle from public.vehicles v
      where v.id = p_vehicle_id and v.is_published and v.status = 'available';
    if p_vehicle is null then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  end if;
  if char_length(p_vehicle) < 1 or char_length(p_vehicle) > 100 then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  if p_start is null or p_end is null or p_start < v_today or p_end < p_start or p_end - p_start > 60 then
    raise exception 'invalid_dates' using errcode = '22023'; end if;
  if p_service not in ('self_drive','with_driver') then raise exception 'invalid_service' using errcode = '22023'; end if;
  if char_length(p_notes) > 1000 then raise exception 'invalid_notes' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_source, '{}'::jsonb)) <> 'object' or char_length(coalesce(p_source, '{}'::jsonb)::text) > 1000 then
    p_source := '{}'::jsonb; end if;

  if (select count(*) from public.bookings b join public.customers c on c.id = b.customer_id
        where c.whatsapp = v_phone and b.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited' using errcode = '53400';
  end if;

  insert into public.customers (name, whatsapp) values (p_name, v_phone)
    on conflict (whatsapp) do update set updated_at = now()
    returning id into v_customer;

  loop
    v_code := 'BK-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    begin
      insert into public.bookings (code, customer_id, requested_vehicle, vehicle_id, start_date, end_date, service, customer_notes, source)
        values (v_code, v_customer, p_vehicle, p_vehicle_id, p_start, p_end, p_service::public.service_type, nullif(p_notes, ''), p_source);
      exit;
    exception when unique_violation then
      v_try := v_try + 1; if v_try > 5 then raise; end if;
    end;
  end loop;

  insert into public.booking_events (booking_id, event, data)
    select id, 'inquiry_submitted', jsonb_build_object('channel', 'website') from public.bookings where code = v_code;
  return v_code;
end $$;
revoke execute on function public.submit_inquiry(text,text,text,date,date,text,text,text,jsonb,uuid) from public;
grant execute on function public.submit_inquiry(text,text,text,date,date,text,text,text,jsonb,uuid) to anon, authenticated;

-- Contoh awal (harga contoh; ubah/hapus dari dashboard). Foto belum ada: unggah foto unit asli.
insert into public.vehicles (name, transmission, seats, price_per_day, driver_price_per_day, is_published, sort_order) values
  ('Toyota Avanza', 'manual', 7, 450000, 300000, true, 1),
  ('Toyota Innova', 'automatic', 7, 750000, 350000, true, 2),
  ('Mitsubishi Xpander', 'automatic', 7, 650000, 350000, true, 3);
