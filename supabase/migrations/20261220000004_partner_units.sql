-- Tahap 3 (bagian 3): rent-to-rent / unit rekanan.
-- Unit rekanan = baris `vehicles` biasa (ownership 'partner'), sehingga blok tanggal, hold, konfirmasi,
-- dan riwayat memakai satu jalur yang sama. Biaya ke pemilik disepakati per unit (angka tetap per hari)
-- lalu DIKUNCI (snapshot) di setiap booking supaya perubahan harga nanti tidak mengubah riwayat.
create type public.vehicle_ownership as enum ('own', 'partner');

create table public.partners (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) between 2 and 100),
  whatsapp text check (whatsapp is null or whatsapp ~ '^[0-9+ ()-]{6,24}$'),
  notes text check (notes is null or char_length(notes) <= 1000),
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create trigger partners_updated before update on public.partners
  for each row execute function public.set_updated_at();
alter table public.partners enable row level security;
revoke all on public.partners from anon, authenticated;
grant select, insert, update, delete on public.partners to authenticated;
create policy partners_admin_all on public.partners for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));

alter table public.vehicles
  add column ownership public.vehicle_ownership not null default 'own',
  add column partner_id uuid references public.partners(id) on delete restrict,
  add column partner_cost_per_day integer check (partner_cost_per_day is null or partner_cost_per_day between 0 and 100000000),
  add constraint vehicles_partner_ok check (
    (ownership = 'partner') = (partner_id is not null)
    and (ownership = 'partner') = (partner_cost_per_day is not null));
create index vehicles_partner_idx on public.vehicles (partner_id);

alter table public.bookings
  add column partner_cost_total numeric(14,0) check (partner_cost_total is null or partner_cost_total >= 0),
  add column owner_confirmed_at timestamptz,
  add column partner_paid_at timestamptz;

-- Booking ke unit rekanan: konfirmasi butuh persetujuan pemilik; biaya ke pemilik dikunci saat konfirmasi.
create function public.bookings_partner_rules() returns trigger
language plpgsql security definer set search_path = '' as $$
declare v record;
begin
  if tg_op = 'UPDATE' and new.vehicle_id is distinct from old.vehicle_id then
    if old.partner_paid_at is not null then raise exception 'partner_already_paid' using errcode = 'P0001'; end if;
    new.owner_confirmed_at := null; new.partner_cost_total := null;
  elsif tg_op = 'UPDATE' and (new.start_date <> old.start_date or new.end_date <> old.end_date)
        and new.partner_cost_total is not distinct from old.partner_cost_total then
    new.partner_cost_total := null; -- tanggal berubah: hitung ulang saat konfirmasi
  end if;

  select ownership, partner_cost_per_day into v from public.vehicles where id = new.vehicle_id;
  if new.vehicle_id is null or v.ownership is distinct from 'partner' then
    new.partner_cost_total := null; new.owner_confirmed_at := null; new.partner_paid_at := null;
    return new;
  end if;

  if new.status in ('confirmed', 'active', 'overdue') then
    if new.owner_confirmed_at is null then raise exception 'owner_confirmation_required' using errcode = 'P0001'; end if;
    if new.partner_cost_total is null then
      new.partner_cost_total := v.partner_cost_per_day::numeric * (new.end_date - new.start_date + 1);
    end if;
  end if;
  return new;
end $$;
revoke execute on function public.bookings_partner_rules() from public, anon, authenticated;
create trigger bookings_partner_rules_trg before insert or update on public.bookings
  for each row execute function public.bookings_partner_rules();
