-- Fase 8c: pintu publik untuk form detail customer. Semua lewat fungsi SECURITY DEFINER; anon tetap tanpa akses tabel.
-- Identitas = form_token acak (122 bit) pada link; kode booking BK-xxxx tidak dipakai untuk akses.

-- 1) Data awal form dari token (nama & WhatsApp tampil read-only di form)
create function public.get_rental_form(p_token text) returns jsonb
language plpgsql stable security definer set search_path = '' as $$
declare r record;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' then return null; end if;
  select b.code, b.status, b.vehicle_id, b.requested_vehicle, b.service, b.start_at, b.end_at, b.customer_notes, b.doc_reject_reason,
         b.docs is not null as has_docs, b.docs_approved, b.address, b.map_link, c.name, c.whatsapp
    into r from public.bookings b join public.customers c on c.id = b.customer_id where b.form_token = p_token;
  if not found then return null; end if;
  return jsonb_build_object(
    'code', r.code, 'name', r.name, 'whatsapp', r.whatsapp, 'vehicleId', r.vehicle_id, 'requestedVehicle', r.requested_vehicle,
    'service', r.service, 'startAt', to_char(r.start_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'),
    'endAt', to_char(r.end_at at time zone 'Asia/Jakarta', 'YYYY-MM-DD"T"HH24:MI'), 'notes', coalesce(r.customer_notes, ''),
    'address', coalesce(r.address, ''), 'mapLink', coalesce(r.map_link, ''), 'rejectReason', r.doc_reject_reason,
    'hasDocs', r.has_docs, 'docsApproved', r.docs_approved,
    -- jadwal & unit hanya boleh diubah customer sebelum booking menahan unit
    'scheduleLocked', r.status not in ('new_inquiry', 'under_review', 'quoted'),
    'closed', r.status not in ('new_inquiry', 'under_review', 'quoted', 'waiting_payment', 'confirmed', 'docs_review') or r.docs_approved);
end $$;
revoke execute on function public.get_rental_form(text) from public;
grant execute on function public.get_rental_form(text) to anon, authenticated;

-- 2) Kirim form detail. Tanpa token = permintaan baru; dengan token = melengkapi/memperbarui permintaan yang sama.
create function public.submit_rental_form(
  p_token text, p_name text, p_whatsapp text, p_vehicle_id uuid, p_service text,
  p_start date, p_start_time text, p_end date, p_address text, p_map_link text, p_notes text,
  p_consent boolean, p_website text default ''
) returns jsonb
language plpgsql security definer set search_path = '' as $$
declare
  v_phone text; v_customer uuid; v_code text; v_today date; v_try int := 0; v_id uuid; v_status public.booking_status;
  v_vname text; v_daily integer; v_driver integer; v_sat timestamptz; v_eat timestamptz; v_tok text; v_ccode text; v_new boolean := false;
begin
  if coalesce(p_website, '') <> '' then return jsonb_build_object('code', 'BK-' || upper(substr(md5(random()::text), 1, 6)), 'token', null, 'customerCode', null); end if;
  v_today := (now() at time zone 'Asia/Jakarta')::date;
  p_address := btrim(coalesce(p_address, '')); p_notes := btrim(coalesce(p_notes, '')); p_map_link := nullif(btrim(coalesce(p_map_link, '')), '');

  if p_consent is not true then raise exception 'consent_required' using errcode = '22023'; end if;
  if char_length(p_address) < 10 or char_length(p_address) > 500 then raise exception 'invalid_address' using errcode = '22023'; end if;
  if p_map_link is not null and (char_length(p_map_link) > 500 or p_map_link !~ '^https://') then raise exception 'invalid_map_link' using errcode = '22023'; end if;
  if char_length(p_notes) > 1000 then raise exception 'invalid_notes' using errcode = '22023'; end if;
  if p_service not in ('self_drive', 'with_driver') then raise exception 'invalid_service' using errcode = '22023'; end if;

  -- jadwal & unit (dipakai untuk permintaan baru, atau untuk pembaruan selagi masih berstatus inquiry)
  if p_vehicle_id is not null then
    select v.name, v.price_per_day, v.driver_price_per_day into v_vname, v_daily, v_driver from public.vehicles v
      where v.id = p_vehicle_id and v.is_published and v.status = 'available';
    if v_vname is null then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  end if;

  if coalesce(p_token, '') <> '' then
    if p_token !~ '^[0-9a-f]{32}$' then raise exception 'invalid_token' using errcode = '22023'; end if;
    select id, status, code, customer_id into v_id, v_status, v_code, v_customer from public.bookings where form_token = p_token for update;
    if v_id is null then raise exception 'invalid_token' using errcode = '22023'; end if;
    if v_status not in ('new_inquiry', 'under_review', 'quoted', 'waiting_payment', 'confirmed', 'docs_review')
       or (select docs_approved from public.bookings where id = v_id) then raise exception 'form_closed' using errcode = 'P0001'; end if;
    if (select count(*) from public.booking_events where booking_id = v_id and created_at > now() - interval '1 hour') >= 20 then
      raise exception 'rate_limited' using errcode = '53400'; end if;
    update public.bookings set address = p_address, map_link = p_map_link, customer_notes = nullif(p_notes, ''), terms_accepted_at = now()
      where id = v_id;
    if v_status in ('new_inquiry', 'under_review', 'quoted') then
      if p_start is null or p_end is null or p_start < v_today or p_end <= p_start or p_end - p_start > 60 then raise exception 'invalid_dates' using errcode = '22023'; end if;
      if p_start_time is null or p_start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid_time' using errcode = '22023'; end if;
      v_sat := ((p_start + p_start_time::time) at time zone 'Asia/Jakarta');
      v_eat := ((p_end + p_start_time::time) at time zone 'Asia/Jakarta');
      update public.bookings set start_at = v_sat, end_at = v_eat, service = p_service::public.service_type,
          vehicle_id = coalesce(p_vehicle_id, vehicle_id), requested_vehicle = coalesce(v_vname, requested_vehicle),
          daily_rate = coalesce(v_daily, daily_rate), driver_rate = coalesce(v_driver, driver_rate)
        where id = v_id;
    end if;
    select c.code into v_ccode from public.customers c where c.id = v_customer;
    insert into public.booking_events (booking_id, event, data) values (v_id, 'rental_form_updated', '{}'::jsonb);
    return jsonb_build_object('code', v_code, 'token', p_token, 'customerCode', v_ccode, 'isNew', false);
  end if;

  -- permintaan baru dari form detail langsung
  p_name := btrim(coalesce(p_name, ''));
  if char_length(p_name) < 2 or char_length(p_name) > 100 then raise exception 'invalid_name' using errcode = '22023'; end if;
  v_phone := regexp_replace(coalesce(p_whatsapp, ''), '[^0-9]', '', 'g');
  if v_phone like '0%' then v_phone := '62' || substr(v_phone, 2); elsif v_phone like '8%' then v_phone := '62' || v_phone; end if;
  if v_phone !~ '^628[0-9]{7,12}$' then raise exception 'invalid_phone' using errcode = '22023'; end if;
  if p_vehicle_id is null then raise exception 'invalid_vehicle' using errcode = '22023'; end if;
  if p_start is null or p_end is null or p_start < v_today or p_end <= p_start or p_end - p_start > 60 then raise exception 'invalid_dates' using errcode = '22023'; end if;
  if p_start_time is null or p_start_time !~ '^([01][0-9]|2[0-3]):[0-5][0-9]$' then raise exception 'invalid_time' using errcode = '22023'; end if;
  v_sat := ((p_start + p_start_time::time) at time zone 'Asia/Jakarta');
  v_eat := ((p_end + p_start_time::time) at time zone 'Asia/Jakarta');
  if (select count(*) from public.bookings b join public.customers c on c.id = b.customer_id
        where c.whatsapp = v_phone and b.created_at > now() - interval '1 hour') >= 5 then raise exception 'rate_limited' using errcode = '53400'; end if;

  insert into public.customers (name, whatsapp) values (p_name, v_phone)
    on conflict (whatsapp) do update set updated_at = now() returning id, code into v_customer, v_ccode;

  loop
    v_code := 'BK-' || upper(substr(md5(random()::text || clock_timestamp()::text), 1, 6));
    begin
      insert into public.bookings (code, customer_id, requested_vehicle, vehicle_id, start_date, end_date, start_at, end_at, daily_rate, driver_rate,
                                   service, customer_notes, address, map_link, terms_accepted_at, source)
        values (v_code, v_customer, v_vname, p_vehicle_id, p_start, p_end, v_sat, v_eat, v_daily, v_driver,
                p_service::public.service_type, nullif(p_notes, ''), p_address, p_map_link, now(), jsonb_build_object('channel', 'form_detail'))
        returning id, form_token into v_id, v_tok;
      exit;
    exception when unique_violation then v_try := v_try + 1; if v_try > 5 then raise; end if;
    end;
  end loop;
  insert into public.booking_events (booking_id, event, data) values (v_id, 'inquiry_submitted', jsonb_build_object('channel', 'form_detail'));
  return jsonb_build_object('code', v_code, 'token', v_tok, 'customerCode', v_ccode, 'isNew', true);
end $$;
revoke execute on function public.submit_rental_form(text, text, text, uuid, text, date, text, date, text, text, text, boolean, text) from public;
grant execute on function public.submit_rental_form(text, text, text, uuid, text, date, text, date, text, text, text, boolean, text) to anon, authenticated;

-- 3) Lampirkan dokumen yang sudah diunggah (harus sudah ada di bucket dan milik token ini)
create function public.attach_rental_docs(p_token text, p_docs jsonb) returns boolean
language plpgsql security definer set search_path = '' as $$
declare v_id uuid; k text; p text; n int;
begin
  if coalesce(p_token, '') !~ '^[0-9a-f]{32}$' or jsonb_typeof(p_docs) <> 'object' then raise exception 'invalid_token' using errcode = '22023'; end if;
  select id into v_id from public.bookings
    where form_token = p_token and not docs_approved and status in ('new_inquiry', 'under_review', 'quoted', 'waiting_payment', 'confirmed', 'docs_review') for update;
  if v_id is null then raise exception 'form_closed' using errcode = 'P0001'; end if;
  foreach k in array array['ktp', 'kk', 'sim'] loop
    p := p_docs ->> k;
    if p is null or p !~ ('^' || p_token || '/' || k || '-[0-9a-f]{8}\.(jpg|png|webp|pdf)$') then raise exception 'invalid_docs' using errcode = '22023'; end if;
    select count(*) into n from storage.objects where bucket_id = 'rental-docs' and name = p;
    if n <> 1 then raise exception 'doc_missing' using errcode = '22023'; end if;
  end loop;
  update public.bookings set docs = jsonb_build_object('ktp', p_docs ->> 'ktp', 'kk', p_docs ->> 'kk', 'sim', p_docs ->> 'sim'),
      doc_review = jsonb_build_object('ktp', 'pending', 'kk', 'pending', 'sim', 'pending'), doc_reject_reason = null, docs_approved = false
    where id = v_id;
  insert into public.booking_events (booking_id, event, data) values (v_id, 'docs_uploaded', '{}'::jsonb);
  return true;
end $$;
revoke execute on function public.attach_rental_docs(text, jsonb) from public;
grant execute on function public.attach_rental_docs(text, jsonb) to anon, authenticated;
