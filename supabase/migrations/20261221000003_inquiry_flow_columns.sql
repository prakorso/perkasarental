-- Fase 8a (bagian 3): inquiry dari website mengisi start_at/end_at (blok 24 jam) dan tarif dari katalog di SERVER (bukan dari klien).
create or replace function public.submit_inquiry(
  p_name text, p_whatsapp text, p_vehicle text, p_start date, p_end date,
  p_service text, p_notes text default '', p_website text default '', p_source jsonb default '{}'::jsonb,
  p_vehicle_id uuid default null, p_start_time text default null
) returns text
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text; v_customer uuid; v_code text; v_today date; v_try int := 0;
  v_daily integer; v_driver integer; v_sat timestamptz; v_eat timestamptz;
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
    select v.name, v.price_per_day, v.driver_price_per_day into p_vehicle, v_daily, v_driver from public.vehicles v
      where v.id = p_vehicle_id and v.is_published and v.status = 'available';
    if p_vehicle is null then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  end if;
  if char_length(p_vehicle) < 1 or char_length(p_vehicle) > 100 then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  if p_start is null or p_end is null or p_start < v_today or p_end < p_start or p_end - p_start > 60 then
    raise exception 'invalid_dates' using errcode = '22023'; end if;
  if p_start_time is not null and p_start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid_time' using errcode = '22023'; end if;
  if p_start_time is not null then
    v_sat := ((p_start + p_start_time::time) at time zone 'Asia/Jakarta');
    v_eat := case when p_end > p_start then ((p_end + p_start_time::time) at time zone 'Asia/Jakarta') else v_sat + interval '24 hours' end;
  end if;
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
      insert into public.bookings (code, customer_id, requested_vehicle, vehicle_id, start_date, start_time, end_date, start_at, end_at, daily_rate, driver_rate, service, customer_notes, source)
        values (v_code, v_customer, p_vehicle, p_vehicle_id, p_start, p_start_time::time, p_end, v_sat, v_eat, v_daily, v_driver, p_service::public.service_type, nullif(p_notes, ''), p_source);
      exit;
    exception when unique_violation then
      v_try := v_try + 1; if v_try > 5 then raise; end if;
    end;
  end loop;

  insert into public.booking_events (booking_id, event, data)
    select id, 'inquiry_submitted', jsonb_build_object('channel', 'website') from public.bookings where code = v_code;
  return v_code;
end $$;
