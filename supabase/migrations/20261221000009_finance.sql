-- Keuangan: pembayaran sewa (dicatat admin saat serah-terima/pengembalian; pembayaran dilakukan offline) dan biaya operasional.
-- Biaya perawatan TIDAK diduplikasi di sini: laporan mengambilnya dari maintenance_records berstatus Selesai.
create sequence public.payment_code_seq;
create sequence public.expense_code_seq;

create table public.payments (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('TX-' || lpad(nextval('public.payment_code_seq')::text, 4, '0')),
  booking_id uuid not null references public.bookings(id) on delete restrict,
  type text not null check (type in ('sewa', 'antar', 'denda', 'tambahan', 'refund')),
  method text not null check (method in ('tunai', 'transfer', 'qris')),
  amount numeric(14,0) not null check (amount > 0),
  paid_on date not null default ((now() at time zone 'Asia/Jakarta')::date),
  note text check (note is null or char_length(note) <= 500),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index payments_booking_idx on public.payments (booking_id);
create index payments_paid_on_idx on public.payments (paid_on desc);
create trigger payments_updated before update on public.payments for each row execute function public.set_updated_at();

create table public.expenses (
  id uuid primary key default gen_random_uuid(),
  code text not null unique default ('EX-' || lpad(nextval('public.expense_code_seq')::text, 4, '0')),
  spent_on date not null default ((now() at time zone 'Asia/Jakarta')::date),
  category text not null check (category in ('Gaji Driver', 'BBM', 'Cuci & Detailing', 'Pajak & Asuransi', 'Operasional Kantor', 'Lainnya')),
  amount numeric(14,0) not null check (amount > 0),
  method text not null check (method in ('tunai', 'transfer', 'qris')),
  vehicle_id uuid references public.vehicles(id) on delete set null,
  notes text check (notes is null or char_length(notes) <= 500),
  created_by uuid default auth.uid(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index expenses_spent_on_idx on public.expenses (spent_on desc);
create trigger expenses_updated before update on public.expenses for each row execute function public.set_updated_at();

alter table public.payments enable row level security;
alter table public.expenses enable row level security;
revoke all on public.payments, public.expenses from anon, authenticated;
-- tanpa DELETE: koreksi dilakukan lewat ubah/refund agar jejak keuangan tidak hilang
grant select, insert, update on public.payments, public.expenses to authenticated;
revoke all on sequence public.payment_code_seq, public.expense_code_seq from anon, authenticated;
grant usage on sequence public.payment_code_seq, public.expense_code_seq to authenticated;
create policy payments_admin_rw on public.payments for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
create policy expenses_admin_rw on public.expenses for all to authenticated
  using ((select public.is_admin())) with check ((select public.is_admin()));
