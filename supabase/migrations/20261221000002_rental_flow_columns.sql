-- Fase 8a (bagian 2): kolom alur sewa v2, kode pelanggan, token form, dan aturan turunan.
-- Hanya MENAMBAH. Data lama tetap valid. Tabel tetap hanya bisa diakses admin (RLS); anon tidak punya hak tabel.

-- Kode pelanggan CUS-0001, ... (urut, aman karena hanya terlihat admin)
create sequence if not exists public.customer_code_seq;
alter table public.customers add column code text;
update public.customers set code = 'CUS-' || lpad(nextval('public.customer_code_seq')::text, 4, '0') where code is null;
alter table public.customers
  alter column code set default ('CUS-' || lpad(nextval('public.customer_code_seq')::text, 4, '0')),
  alter column code set not null,
  add constraint customers_code_key unique (code);

alter table public.bookings
  add column start_at timestamptz,
  add column end_at timestamptz,
  -- token acak untuk link form detail (BUKAN kode booking yang bisa ditebak). 122 bit acak.
  add column form_token text not null default replace(gen_random_uuid()::text, '-', ''),
  add column daily_rate integer check (daily_rate is null or (daily_rate >= 0 and daily_rate <= 100000000)),
  add column driver_rate integer check (driver_rate is null or (driver_rate >= 0 and driver_rate <= 100000000)),
  add column address text check (address is null or char_length(address) <= 500),
  add column map_link text check (map_link is null or (char_length(map_link) <= 500 and map_link ~ '^https://')),
  add column distance_km numeric(6,1) check (distance_km is null or (distance_km >= 0 and distance_km <= 1000)),
  add column delivery_fee integer check (delivery_fee is null or (delivery_fee >= 0 and delivery_fee <= 10000000)),
  add column delivery_locked boolean not null default false,
  add column terms_accepted_at timestamptz,
  add column docs jsonb,                       -- {ktp,kk,sim}: path file di bucket privat
  add column doc_review jsonb,                 -- {ktp,kk,sim}: pending|ok|rejected
  add column doc_reject_reason text check (doc_reject_reason is null or char_length(doc_reject_reason) <= 500),
  add column docs_approved boolean not null default false,
  add column handover_verified boolean not null default false,
  add column agreement jsonb,                  -- {version,hash,signedAt,ua,signaturePath}
  add column collateral jsonb,                 -- {model,plate,owner,condition,stnkChecked,photoPath,recordedAt,returnedAt}
  add column started_at timestamptz,
  add column returned_at timestamptz,
  add column late_fee_amount integer check (late_fee_amount is null or late_fee_amount >= 0),
  add column return_corrections jsonb not null default '[]'::jsonb,
  add column late_confirmed boolean not null default false,
  add column notif jsonb not null default '{}'::jsonb,
  add constraint bookings_at_ok check (start_at is null or end_at is null or end_at > start_at),
  add constraint bookings_flow_json_ok check (
    (docs is null or jsonb_typeof(docs) = 'object') and (doc_review is null or jsonb_typeof(doc_review) = 'object')
    and (agreement is null or jsonb_typeof(agreement) = 'object') and (collateral is null or jsonb_typeof(collateral) = 'object')
    and jsonb_typeof(return_corrections) = 'array' and jsonb_typeof(notif) = 'object');
create unique index bookings_form_token_key on public.bookings (form_token);

-- Isi start_at/end_at untuk data lama (WIB, jam 00:00 bila jam mulai kosong)
update public.bookings set
  start_at = ((start_date + coalesce(start_time, time '00:00')) at time zone 'Asia/Jakarta'),
  end_at   = ((greatest(end_date, start_date + 1) + coalesce(start_time, time '00:00')) at time zone 'Asia/Jakarta')
where start_at is null;

-- Kolom tanggal lama diturunkan dari start_at/end_at agar blok ketersediaan tetap konsisten (sampai Fase 8e)
create function public.bookings_derive_dates() returns trigger language plpgsql set search_path = '' as $$
begin
  if new.start_at is not null and new.end_at is not null then
    new.start_date := (new.start_at at time zone 'Asia/Jakarta')::date;
    new.end_date := (new.end_at at time zone 'Asia/Jakarta')::date;
    new.start_time := (new.start_at at time zone 'Asia/Jakarta')::time;
  end if;
  return new;
end $$;
create trigger bookings_a_derive_dates before insert or update on public.bookings
  for each row execute function public.bookings_derive_dates();

-- Status yang menahan unit: hold (waiting_payment) dan booking (confirmed s/d overdue, termasuk status baru)
create or replace function public.sync_booking_block() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  want text; cur public.vehicle_blocks%rowtype; clash record;
begin
  want := case when new.status = 'waiting_payment' then 'hold'
               when new.status in ('confirmed', 'docs_review', 'ready_for_handover', 'active', 'overdue') then 'booking' end;
  select * into cur from public.vehicle_blocks where booking_id = new.id and released_at is null limit 1;

  if want is null then
    if cur.id is not null then update public.vehicle_blocks set released_at = now() where id = cur.id; end if;
    return new;
  end if;

  if new.vehicle_id is null then raise exception 'vehicle_required' using errcode = 'P0001'; end if;

  update public.vehicle_blocks set released_at = now()
    where kind = 'hold' and released_at is null and expires_at <= now() and vehicle_id = new.vehicle_id and booking_id is distinct from new.id;

  begin
    if cur.id is null then
      insert into public.vehicle_blocks (vehicle_id, booking_id, kind, start_date, end_date, expires_at)
        values (new.vehicle_id, new.id, want::public.block_kind, new.start_date, new.end_date,
                case when want = 'hold' then now() + interval '24 hours' end);
    else
      update public.vehicle_blocks set vehicle_id = new.vehicle_id, start_date = new.start_date, end_date = new.end_date,
          kind = want::public.block_kind,
          expires_at = case when want = 'hold' then coalesce(cur.expires_at, now() + interval '24 hours') end
        where id = cur.id;
    end if;
  exception when exclusion_violation then
    select b.code as code, vb.kind as kind, vb.start_date as s, vb.end_date as e into clash
      from public.vehicle_blocks vb left join public.bookings b on b.id = vb.booking_id
      where vb.vehicle_id = new.vehicle_id and vb.released_at is null and vb.booking_id is distinct from new.id
        and daterange(vb.start_date, vb.end_date, '[]') && daterange(new.start_date, new.end_date, '[]') limit 1;
    raise exception 'unit_not_available: % (% s/d %)', coalesce(clash.code, clash.kind::text), clash.s, clash.e using errcode = 'P0001';
  end;
  return new;
end $$;
revoke execute on function public.sync_booking_block() from public, anon, authenticated;
drop trigger bookings_sync_block on public.bookings;
create trigger bookings_sync_block after insert or update of status, start_date, end_date, vehicle_id on public.bookings
  for each row execute function public.sync_booking_block();

-- Biaya rekanan memakai jumlah hari SEWA (blok 24 jam), bukan hitung inklusif lama
create or replace function public.bookings_partner_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record; days integer;
begin
  if tg_op = 'UPDATE' and new.vehicle_id is distinct from old.vehicle_id then
    if old.partner_paid_at is not null then raise exception 'partner_already_paid' using errcode = 'P0001'; end if;
    new.owner_confirmed_at := null; new.partner_cost_total := null;
  elsif tg_op = 'UPDATE' and (new.start_at is distinct from old.start_at or new.end_at is distinct from old.end_at
        or new.start_date <> old.start_date or new.end_date <> old.end_date)
        and new.partner_cost_total is not distinct from old.partner_cost_total then
    new.partner_cost_total := null;
  end if;

  select ownership, partner_cost_per_day into v from public.vehicles where id = new.vehicle_id;
  if new.vehicle_id is null or v.ownership is distinct from 'partner' then
    new.partner_cost_total := null; new.owner_confirmed_at := null; new.partner_paid_at := null;
    return new;
  end if;

  if new.status in ('confirmed', 'docs_review', 'ready_for_handover', 'active', 'overdue') then
    if new.owner_confirmed_at is null then raise exception 'owner_confirmation_required' using errcode = 'P0001'; end if;
    if new.partner_cost_total is null then
      days := case when new.start_at is not null and new.end_at is not null
                   then greatest(1, ceil(extract(epoch from (new.end_at - new.start_at)) / 86400.0))::integer
                   else new.end_date - new.start_date + 1 end;
      new.partner_cost_total := v.partner_cost_per_day::numeric * days;
    end if;
  end if;
  return new;
end $$;
