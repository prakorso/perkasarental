-- Fase 8e: ketersediaan unit berdasarkan JAM (bukan tanggal), dengan jeda 2 jam setelah tiap sewa.
-- Blok menahan [start_at, end_at + 2 jam) untuk hold/booking; blok lain (perawatan/pemakaian pemilik) tanpa jeda.
-- Sewa A berakhir 10:00 → sewa B baru boleh mulai 12:00 hari yang sama.

alter table public.vehicle_blocks add column start_at timestamptz, add column end_at timestamptz, add column blocked_until timestamptz;
update public.vehicle_blocks set start_at = (start_date::timestamp at time zone 'Asia/Jakarta'),
  end_at = ((end_date + 1)::timestamp at time zone 'Asia/Jakarta') where start_at is null;
alter table public.vehicle_blocks alter column start_at set not null, alter column end_at set not null;
alter table public.vehicle_blocks add constraint vehicle_blocks_time_ok check (end_at > start_at);

-- blocked_until selalu dihitung server (tidak dipercaya dari klien)
create function public.vehicle_blocks_set_until() returns trigger language plpgsql set search_path = '' as $$
begin
  new.blocked_until := new.end_at + case when new.kind in ('hold', 'booking') then interval '2 hours' else interval '0' end;
  return new;
end $$;
create trigger vehicle_blocks_a_until before insert or update on public.vehicle_blocks
  for each row execute function public.vehicle_blocks_set_until();
update public.vehicle_blocks set kind = kind; -- isi blocked_until untuk baris lama (bila ada)
alter table public.vehicle_blocks alter column blocked_until set not null;

alter table public.vehicle_blocks drop constraint vehicle_blocks_no_overlap;
alter table public.vehicle_blocks add constraint vehicle_blocks_no_overlap exclude using gist (
  vehicle_id extensions.gist_uuid_ops with =,
  tstzrange(start_at, blocked_until) with &&
) where (released_at is null);

create or replace function public.sync_booking_block() returns trigger
language plpgsql security definer set search_path = '' as $$
declare
  want text; cur public.vehicle_blocks%rowtype; clash record; v_s timestamptz; v_e timestamptz;
begin
  want := case when new.status = 'waiting_payment' then 'hold'
               when new.status in ('confirmed', 'docs_review', 'ready_for_handover', 'active', 'overdue') then 'booking' end;
  select * into cur from public.vehicle_blocks where booking_id = new.id and released_at is null limit 1;

  if want is null then
    if cur.id is not null then update public.vehicle_blocks set released_at = now() where id = cur.id; end if;
    return new;
  end if;

  if new.vehicle_id is null then raise exception 'vehicle_required' using errcode = 'P0001'; end if;
  v_s := coalesce(new.start_at, new.start_date::timestamp at time zone 'Asia/Jakarta');
  v_e := coalesce(new.end_at, (new.end_date + 1)::timestamp at time zone 'Asia/Jakarta');

  update public.vehicle_blocks set released_at = now()
    where kind = 'hold' and released_at is null and expires_at <= now() and vehicle_id = new.vehicle_id and booking_id is distinct from new.id;

  begin
    if cur.id is null then
      insert into public.vehicle_blocks (vehicle_id, booking_id, kind, start_date, end_date, start_at, end_at, expires_at)
        values (new.vehicle_id, new.id, want::public.block_kind, new.start_date, new.end_date, v_s, v_e,
                case when want = 'hold' then now() + interval '24 hours' end);
    else
      update public.vehicle_blocks set vehicle_id = new.vehicle_id, start_date = new.start_date, end_date = new.end_date,
          start_at = v_s, end_at = v_e, kind = want::public.block_kind,
          expires_at = case when want = 'hold' then coalesce(cur.expires_at, now() + interval '24 hours') end
        where id = cur.id;
    end if;
  exception when exclusion_violation then
    select b.code as code, vb.kind as kind, vb.start_at as s, vb.blocked_until as e into clash
      from public.vehicle_blocks vb left join public.bookings b on b.id = vb.booking_id
      where vb.vehicle_id = new.vehicle_id and vb.released_at is null and vb.booking_id is distinct from new.id
        and tstzrange(vb.start_at, vb.blocked_until) && tstzrange(v_s, v_e + interval '2 hours') limit 1;
    raise exception 'unit_not_available: % (% s/d %, termasuk jeda 2 jam)', coalesce(clash.code, clash.kind::text),
      to_char(clash.s at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'), to_char(clash.e at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI') using errcode = 'P0001';
  end;
  return new;
end $$;
revoke execute on function public.sync_booking_block() from public, anon, authenticated;
drop trigger bookings_sync_block on public.bookings;
create trigger bookings_sync_block after insert or update of status, start_date, end_date, start_at, end_at, vehicle_id on public.bookings
  for each row execute function public.sync_booking_block();

-- Publik: rentang terisi. Kunci lama (start/end = tanggal WIB) dipertahankan; startAt/endAt (WIB, termasuk jeda) ditambahkan.
create or replace function public.get_unavailable_ranges(p_vehicle uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  select coalesce(jsonb_agg(jsonb_build_object(
      'start', (vb.start_at at time zone 'Asia/Jakarta')::date, 'end', (vb.end_at at time zone 'Asia/Jakarta')::date,
      'startAt', to_char(vb.start_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'),
      'endAt', to_char(vb.blocked_until at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI')) order by vb.start_at), '[]'::jsonb)
  from public.vehicle_blocks vb join public.vehicles v on v.id = vb.vehicle_id
  where vb.vehicle_id = p_vehicle and v.is_published and v.status = 'available'
    and vb.released_at is null and (vb.expires_at is null or vb.expires_at > now())
    and vb.blocked_until > now() and vb.start_at <= now() + interval '120 days';
$$;
