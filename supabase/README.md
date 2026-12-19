# Supabase (project `perkasarent.id`)

Project terpisah dari Perkasa Motors / Finance Plan. Migrasi ada di `supabase/migrations/` dan **sudah diterapkan** ke project.

## Model akses (Tahap 1)
- `anon` **tidak** punya hak apa pun atas tabel. Satu-satunya pintu publik: RPC `submit_inquiry()` (validasi, normalisasi nomor, honeypot, batas 5 inquiry/nomor/jam).
- Data hanya bisa dibaca/diubah user yang ada di `admin_users` (cek lewat `is_admin()` di RLS).
- Pelanggan yang sudah ada tidak ditimpa oleh data publik.

## Membuat akun Owner
1. Supabase Dashboard → Authentication → Users → Add user (email + kata sandi). Matikan sign-up publik (Authentication → Sign In / Providers → "Allow new users to sign up" = off).
2. Daftarkan sebagai Owner (SQL Editor):
   ```sql
   insert into public.admin_users (user_id) select id from auth.users where email = 'EMAIL_OWNER';
   ```

## Environment
Salin `.env.example` ke `.env.local`, isi `VITE_SUPABASE_URL` dan `VITE_SUPABASE_PUBLISHABLE_KEY`. Tanpa nilai ini aplikasi berjalan dalam mode demo (data contoh). Di Netlify, set kedua variabel yang sama.
