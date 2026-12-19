-- Pengaturan tampilan website (satu baris) + bucket aset publik.
-- Dibaca publik hanya lewat RPC get_site_settings(); ditulis hanya oleh Owner (is_admin()).
create table public.site_settings (
  id boolean primary key default true check (id),
  brand_name text not null default 'Garasi Perkasa' check (char_length(brand_name) between 1 and 60),
  tagline text check (char_length(tagline) <= 200),
  logo_url text check (logo_url is null or logo_url ~ '^https://'),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9+ ()-]{6,24}$'),
  email text check (email is null or (char_length(email) <= 120 and email ~ '^[^@\s]+@[^@\s]+\.[^@\s]+$')),
  location text check (char_length(location) <= 160),
  instagram_url text check (instagram_url is null or instagram_url ~ '^https://'),
  tiktok_url text check (tiktok_url is null or tiktok_url ~ '^https://'),
  website_url text check (website_url is null or website_url ~ '^https://'),
  hero_title text check (char_length(hero_title) <= 90),
  hero_description text check (char_length(hero_description) <= 280),
  hero_image_url text check (hero_image_url is null or hero_image_url ~ '^https://'),
  updated_at timestamptz not null default now()
);
insert into public.site_settings (id) values (true);
alter table public.site_settings enable row level security;
revoke all on public.site_settings from anon, authenticated;
grant select, update on public.site_settings to authenticated;
create policy site_settings_admin_select on public.site_settings for select to authenticated using (public.is_admin());
create policy site_settings_admin_update on public.site_settings for update to authenticated using (public.is_admin()) with check (public.is_admin());

create or replace function public.get_site_settings() returns jsonb
language sql security definer set search_path = public stable as $$
  select to_jsonb(s) - 'id' - 'updated_at' from public.site_settings s where id;
$$;
revoke all on function public.get_site_settings() from public;
grant execute on function public.get_site_settings() to anon, authenticated;

-- Bucket publik (baca), tulis hanya Owner. Maks 2 MB; PNG/JPEG/WebP saja (tanpa SVG).
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('site-assets', 'site-assets', true, 2097152, array['image/png','image/jpeg','image/webp'])
on conflict (id) do update set public = true, file_size_limit = 2097152, allowed_mime_types = array['image/png','image/jpeg','image/webp'];
create policy site_assets_admin_insert on storage.objects for insert to authenticated with check (bucket_id = 'site-assets' and public.is_admin());
create policy site_assets_admin_update on storage.objects for update to authenticated using (bucket_id = 'site-assets' and public.is_admin()) with check (bucket_id = 'site-assets' and public.is_admin());
create policy site_assets_admin_delete on storage.objects for delete to authenticated using (bucket_id = 'site-assets' and public.is_admin());
