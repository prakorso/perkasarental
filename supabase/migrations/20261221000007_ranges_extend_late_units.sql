-- Unit yang belum dikembalikan (aktif/terlambat) tetap tampil terisi di website sampai benar-benar kembali, walau lewat jadwal.
create or replace function public.get_unavailable_ranges(p_vehicle uuid) returns jsonb
language sql stable security definer set search_path = '' as $$
  with r as (
    select vb.start_at, vb.end_at,
           case when b.status in ('active', 'overdue') then greatest(vb.blocked_until, now() + interval '2 hours') else vb.blocked_until end as until_at
    from public.vehicle_blocks vb
    join public.vehicles v on v.id = vb.vehicle_id
    left join public.bookings b on b.id = vb.booking_id
    where vb.vehicle_id = p_vehicle and v.is_published and v.status = 'available'
      and vb.released_at is null and (vb.expires_at is null or vb.expires_at > now())
  )
  select coalesce(jsonb_agg(jsonb_build_object(
      'start', (start_at at time zone 'Asia/Jakarta')::date, 'end', (until_at at time zone 'Asia/Jakarta')::date,
      'startAt', to_char(start_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'),
      'endAt', to_char(until_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI')) order by start_at), '[]'::jsonb)
  from r where until_at > now() and start_at <= now() + interval '120 days';
$$;
