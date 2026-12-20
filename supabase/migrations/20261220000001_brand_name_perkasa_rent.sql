-- Nama bisnis resmi: Perkasa Rent (sebelumnya nama kerja "Garasi Perkasa").
alter table public.site_settings alter column brand_name set default 'Perkasa Rent';
update public.site_settings set brand_name = 'Perkasa Rent' where id and brand_name = 'Garasi Perkasa';
