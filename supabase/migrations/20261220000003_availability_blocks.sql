-- Tahap 3 (bagian 2): ketersediaan unit & pencegahan bentrok tanggal (double booking).
-- Aturan (PRD 16.2): inquiry tidak memblokir; HOLD (status waiting_payment, default 24 jam) dan BOOKING
-- (confirmed/active/overdue) memblokir tanggal unit. Penegakan di database (exclusion constraint), bukan di aplikasi.
-- Rentang tanggal INKLUSIF [mulai, selesai], sama seperti perhitungan harga di website.
create extension if not exists btree_gist with schema extensions;

create type public.block_kind as enum ('hold', 'booking', 'maintenance', 'owner_use');

create table public.vehicle_blocks (
  id uuid primary key default gen_random_uuid(),
  vehicle_id uuid not null references public.vehicles(id) on delete restrict,
  booking_id uuid references public.bookings(id) on delete cascade,
  kind public.block_kind not null,
  start_date date not null,
  end_date date not null,
  expires_at timestamptz,
  released_at timestamptz,
  note text check (note is null or char_length(note) <= 500),
  created_at timestamptz not null default now(),
  constraint vehicle_blocks_dates_ok check (end_date >= start_date),
  constraint vehicle_blocks_hold_expiry check ((kind = 'hold') = (expires_at is not null)),
  constraint vehicle_blocks_booking_link check ((kind in ('hold', 'booking')) = (booking_id is not null)),
  constraint vehicle_blocks_no_overlap exclude using gist (
    vehicle_id extensions.gist_uuid_ops with =,
    daterange(start_date, end_date, '[]') with &&
  ) where (released_at is null)
);
create index vehicle_blocks_booking_idx on public.vehicle_blocks (booking_id);

alter table public.vehicle_blocks enable row level security;
revoke all on public.vehicle_blocks from anon, authenticated;
grant select, insert, update, delete on public.vehicle_blocks to authenticated;
create policy vehicle_blocks_admin_all on public.vehicle_blocks for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

-- Sinkronkan blok dengan status booking (dipicu setiap perubahan status/tanggal/unit).
create function public.sync_booking_block() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  want text; cur public.vehicle_blocks%rowtype; clash record;
begin
  want := case when new.status = 'waiting_payment' then 'hold'
               when new.status in ('confirmed', 'active', 'overdue') then 'booking' end;
  select * into cur from public.vehicle_blocks where booking_id = new.id and released_at is null limit 1;

  if want is null then
    if cur.id is not null then update public.vehicle_blocks set released_at = now() where id = cur.id; end if;
    return new;
  end if;

  if new.vehicle_id is null then raise exception 'vehicle_required' using errcode = 'P0001'; end if;

  -- hold lain yang sudah kedaluwarsa tidak boleh menghalangi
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

create trigger bookings_sync_block after insert or update of status, start_date, end_date, vehicle_id on public.bookings
  for each row execute function public.sync_booking_block();

-- Hold kedaluwarsa dilepas secara "lazy" (dipanggil dashboard saat dibuka); booking kembali ke Quoted.
create function public.release_expired_holds() returns integer
language plpgsql security definer set search_path = '' as $$
declare n integer;
begin
  if not (select public.is_admin()) then raise exception 'forbidden' using errcode = '42501'; end if;
  update public.vehicle_blocks set released_at = now() where kind = 'hold' and released_at is null and expires_at <= now();
  with b as (
    update public.bookings set status = 'quoted'
      where status = 'waiting_payment'
        and not exists (select 1 from public.vehicle_blocks vb where vb.booking_id = bookings.id and vb.released_at is null)
      returning id)
  insert into public.booking_events (booking_id, event, data) select id, 'hold_expired', '{}'::jsonb from b;
  get diagnostics n = row_count;
  return n;
end $$;
revoke execute on function public.release_expired_holds() from public, anon;
grant execute on function public.release_expired_holds() to authenticated;

-- Publik: rentang tanggal terisi suatu unit (tanpa data booking/pelanggan), 120 hari ke depan.
create function public.get_unavailable_ranges(p_vehicle uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object('start', vb.start_date, 'end', vb.end_date) order by vb.start_date), '[]'::jsonb)
  from public.vehicle_blocks vb join public.vehicles v on v.id = vb.vehicle_id
  where vb.vehicle_id = p_vehicle and v.is_published and v.status = 'available'
    and vb.released_at is null and (vb.expires_at is null or vb.expires_at > now())
    and vb.end_date >= (now() at time zone 'Asia/Jakarta')::date
    and vb.start_date <= (now() at time zone 'Asia/Jakarta')::date + 120;
$$;
revoke execute on function public.get_unavailable_ranges(uuid) from public;
grant execute on function public.get_unavailable_ranges(uuid) to anon, authenticated;
