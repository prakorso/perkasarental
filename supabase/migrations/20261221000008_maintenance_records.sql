-- Perawatan unit: jadwal servis/perbaikan nyata. Perawatan yang terjadwal/berlangsung menahan unit di kalender
-- (blok kind 'maintenance', seluruh hari dari tanggal mulai s/d selesai) dan ditolak bila bentrok dengan hold/booking.
create sequence public.maintenance_code_seq;

create table public.maintenance_records (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('MT-' || lpad(nextval('public.maintenance_code_seq')::text, 4, '0')),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  type text not null check (char_length(type) between 2 and 100),
  start_date date not null,
  end_date date not null,
  vendor text check (vendor is null or char_length(vendor) <= 100),
  cost numeric(14,0) not null default 0 check (cost >= 0),
  status text not null default 'scheduled' check (status in ('scheduled', 'in_progress', 'done', 'cancelled')),
  next_service_date date,
  next_service_km integer check (next_service_km is null or next_service_km >= 0),
  notes text check (notes is null or char_length(notes) <= 1000),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint maintenance_dates_ok check (end_date >= start_date)
);
create index maintenance_vehicle_idx on public.maintenance_records (vehicle_id, start_date desc);
create trigger maintenance_updated before update on public.maintenance_records for each row execute function public.set_updated_at();

alter table public.maintenance_records enable row level security;
revoke all on public.maintenance_records from anon, authenticated;
grant select, insert, update, delete on public.maintenance_records to authenticated;
revoke all on sequence public.maintenance_code_seq from anon, authenticated;
grant usage on sequence public.maintenance_code_seq to authenticated;
create policy maintenance_admin_all on public.maintenance_records for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.vehicle_blocks add column maintenance_id uuid references public.maintenance_records(id) on delete cascade;
create index vehicle_blocks_maintenance_idx on public.vehicle_blocks (maintenance_id);

create function public.sync_maintenance_block() returns trigger
language plpgsql security definer set search_path = '' as $$
declare cur public.vehicle_blocks%rowtype; clash record; v_s timestamptz; v_e timestamptz; want boolean;
begin
  want := new.status in ('scheduled', 'in_progress');
  select * into cur from public.vehicle_blocks where maintenance_id = new.id and released_at is null limit 1;
  if not want then
    if cur.id is not null then update public.vehicle_blocks set released_at = now() where id = cur.id; end if;
    return new;
  end if;
  v_s := new.start_date::timestamp at time zone 'Asia/Jakarta';
  v_e := (new.end_date + 1)::timestamp at time zone 'Asia/Jakarta';
  update public.vehicle_blocks set released_at = now()
    where kind = 'hold' and released_at is null and expires_at <= now() and vehicle_id = new.vehicle_id;
  begin
    if cur.id is null then
      insert into public.vehicle_blocks (vehicle_id, maintenance_id, kind, start_date, end_date, start_at, end_at, note)
        values (new.vehicle_id, new.id, 'maintenance', new.start_date, new.end_date, v_s, v_e, new.type);
    else
      update public.vehicle_blocks set vehicle_id = new.vehicle_id, start_date = new.start_date, end_date = new.end_date,
        start_at = v_s, end_at = v_e, note = new.type where id = cur.id;
    end if;
  exception when exclusion_violation then
    select b.code as code, vb.kind as kind, vb.start_at as s, vb.blocked_until as e into clash
      from public.vehicle_blocks vb left join public.bookings b on b.id = vb.booking_id
      where vb.vehicle_id = new.vehicle_id and vb.released_at is null and vb.maintenance_id is distinct from new.id
        and tstzrange(vb.start_at, vb.blocked_until) && tstzrange(v_s, v_e) limit 1;
    raise exception 'unit_not_available: % (% s/d %, termasuk jeda 2 jam)', coalesce(clash.code, clash.kind::text),
      to_char(clash.s at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'), to_char(clash.e at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI') using errcode = 'P0001';
  end;
  return new;
end $$;
revoke execute on function public.sync_maintenance_block() from public, anon, authenticated;
create trigger maintenance_sync_block after insert or update of status, start_date, end_date, vehicle_id, type on public.maintenance_records
  for each row execute function public.sync_maintenance_block();
