-- Fase 8b: penyimpanan PRIVAT untuk dokumen customer (KTP/KK/SIM), tanda tangan, dan foto jaminan.
-- Prinsip: customer (anon) hanya boleh MENGUNGGAH ke folder berisi token form miliknya; tidak bisa membaca, menimpa, atau menghapus.
-- Admin (Owner) membaca lewat tautan bertanda tangan yang cepat kedaluwarsa. Bucket tidak publik.

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('rental-docs', 'rental-docs', false, 5242880, array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do update set public = false, file_size_limit = 5242880,
  allowed_mime_types = array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'];

-- Boleh unggah? Nama file harus: <token>/<ktp|kk|sim>-<8 hex>.<jpg|png|webp|pdf>; token harus milik booking yang dokumennya belum disetujui;
-- maksimal 12 file per token (cegah spam/penyalahgunaan penyimpanan).
create function public.can_upload_rental_doc(p_name text) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_name ~ '^[0-9a-f]{32}/(ktp|kk|sim)-[0-9a-f]{8}\.(jpg|png|webp|pdf)$'
    and exists (select 1 from public.bookings b
                where b.form_token = split_part(p_name, '/', 1)
                  and not b.docs_approved
                  and b.status in ('new_inquiry', 'under_review', 'quoted', 'waiting_payment', 'confirmed', 'docs_review'))
    and (select count(*) from storage.objects o
         where o.bucket_id = 'rental-docs' and o.name like split_part(p_name, '/', 1) || '/%') < 12;
$$;
revoke execute on function public.can_upload_rental_doc(text) from public;
grant execute on function public.can_upload_rental_doc(text) to anon, authenticated;

create policy rental_docs_customer_upload on storage.objects for insert to anon, authenticated
  with check (bucket_id = 'rental-docs' and public.can_upload_rental_doc(name));
create policy rental_docs_admin_all on storage.objects for all to authenticated
  using (bucket_id = 'rental-docs' and (select public.is_admin()))
  with check (bucket_id = 'rental-docs' and (select public.is_admin()));
