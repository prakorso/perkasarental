-- Foundation: Owner allowlist + customers + inquiries/bookings + audit trail.
-- Aturan akses: anon TIDAK bisa membaca/menulis tabel apa pun; satu-satunya pintu publik
-- adalah fungsi submit_inquiry(). Hanya user yang terdaftar di admin_users yang bisa mengakses data.

create type public.booking_status as enum
  ('new_inquiry','under_review','quoted','waiting_payment','confirmed','active','completed','cancelled','overdue');
create type public.service_type as enum ('self_drive','with_driver');

-- updated_at helper
create function public.set_updated_at() returns trigger
language plpgsql set search_path = '' as $$
begin new.updated_at = now(); return new; end $$;

-- Owner allowlist (MVP: satu akun Owner)
create table public.admin_users (
  user_id uuid primary key references auth.users(id) on delete cascade,
  role text not null default 'owner' check (role = 'owner'),
  created_at timestamptz not null default now()
);
alter table public.admin_users enable row level security;
create policy admin_users_self_read on public.admin_users
  for select to authenticated using (user_id = (select auth.uid()));

create function public.is_admin() returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.admin_users where user_id = (select auth.uid()));
$$;
revoke execute on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

-- Pelanggan
create table public.customers (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  whatsapp text not null unique check (whatsapp ~ '^628[0-9]{7,12}$'),
  email text check (email is null or char_length(email) <= 200),
  status text not null default 'baru' check (status in ('baru','aktif','vip','perlu_perhatian')),
  notes text check (notes is null or char_length(notes) <= 2000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger customers_updated before update on public.customers
  for each row execute function public.set_updated_at();

-- Inquiry & booking (satu tabel, dibedakan oleh status)
create table public.bookings (
  id uuid primary key default gen_random_uuid(),
  code text not null unique,
  customer_id uuid not null references public.customers(id) on delete restrict,
  requested_vehicle text not null check (char_length(requested_vehicle) between 1 and 100),
  start_date date not null,
  end_date date not null,
  service public.service_type not null,
  customer_notes text check (customer_notes is null or char_length(customer_notes) <= 1000),
  admin_notes text check (admin_notes is null or char_length(admin_notes) <= 2000),
  status public.booking_status not null default 'new_inquiry',
  quoted_amount numeric(14,0) check (quoted_amount is null or quoted_amount >= 0),
  source jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint bookings_dates_ok check (end_date >= start_date)
);
create index bookings_customer_idx on public.bookings (customer_id);
create index bookings_status_created_idx on public.bookings (status, created_at desc);
create trigger bookings_updated before update on public.bookings
  for each row execute function public.set_updated_at();

-- Jejak audit
create table public.booking_events (
  id bigint generated always as identity primary key,
  booking_id uuid not null references public.bookings(id) on delete cascade,
  actor uuid,
  event text not null,
  data jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);
create index booking_events_booking_idx on public.booking_events (booking_id, created_at);

-- RLS: hanya admin
alter table public.customers enable row level security;
alter table public.bookings enable row level security;
alter table public.booking_events enable row level security;

create policy customers_admin_all on public.customers for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy bookings_admin_all on public.bookings for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy booking_events_admin_read on public.booking_events for select to authenticated
  using ((select public.is_admin()));
create policy booking_events_admin_insert on public.booking_events for insert to authenticated
  with check ((select public.is_admin()));

revoke all on public.customers, public.bookings, public.booking_events, public.admin_users from anon;

-- Pintu publik: kirim inquiry dari website
create function public.submit_inquiry(
  p_name text, p_whatsapp text, p_vehicle text, p_start date, p_end date,
  p_service text, p_notes text default '', p_website text default '', p_source jsonb default '{}'::jsonb
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text; v_customer uuid; v_code text; v_today date; v_try int := 0;
begin
  -- honeypot: pura-pura sukses tanpa menyimpan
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
  if char_length(p_vehicle) < 1 or char_length(p_vehicle) > 100 then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  if p_start is null or p_end is null or p_start < v_today or p_end < p_start or p_end - p_start > 60 then
    raise exception 'invalid_dates' using errcode = '22023'; end if;
  if p_service not in ('self_drive','with_driver') then raise exception 'invalid_service' using errcode = '22023'; end if;
  if char_length(p_notes) > 1000 then raise exception 'invalid_notes' using errcode = '22023'; end if;
  if jsonb_typeof(coalesce(p_source, '{}'::jsonb)) <> 'object' or char_length(coalesce(p_source, '{}'::jsonb)::text) > 1000 then
    p_source := '{}'::jsonb; end if;

  -- batas laju: maks 5 inquiry per nomor per jam
  if (select count(*) from public.bookings b join public.customers c on c.id = b.customer_id
        where c.whatsapp = v_phone and b.created_at > now() - interval '1 hour') >= 5 then
    raise exception 'rate_limited' using errcode = '53400';
  end if;

  -- pelanggan existing tidak ditimpa oleh data publik
  insert into public.customers (name, whatsapp) values (p_name, v_phone)
    on conflict (whatsapp) do update set updated_at = now()
    returning id into v_customer;

  loop
    v_code := 'BK-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    begin
      insert into public.bookings (code, customer_id, requested_vehicle, start_date, end_date, service, customer_notes, source)
        values (v_code, v_customer, p_vehicle, p_start, p_end, p_service::public.service_type, nullif(p_notes, ''), p_source);
      exit;
    exception when unique_violation then
      v_try := v_try + 1; if v_try > 5 then raise; end if;
    end;
  end loop;

  insert into public.booking_events (booking_id, event, data)
    select id, 'inquiry_submitted', jsonb_build_object('channel', 'website') from public.bookings where code = v_code;
  return v_code;
end $$;
revoke execute on function public.submit_inquiry(text,text,text,date,date,text,text,text,jsonb) from public;
grant execute on function public.submit_inquiry(text,text,text,date,date,text,text,text,jsonb) to anon, authenticated;
