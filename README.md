# Garasi Perkasa — Customer-Facing Rental Website (Frontend Design Only)

**Status:** Tahap 1–2 dimulai (branch `feat/backend-foundation`). Form website menyimpan inquiry ke Supabase; CMS memakai login Owner dan menampilkan inquiry langsung. Modul CMS lain masih data contoh. Lihat [`supabase/README.md`](supabase/README.md). Tanpa `.env.local` aplikasi berjalan dalam mode demo.

## Menjalankan

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # typecheck + build produksi ke dist/
npm test           # unit test validasi & format
```

## Branding (belum final)

Semua identitas ada di **`src/config/brand.ts`**: `brandName`, `brandLogo`, `brandTagline`, `contactWhatsApp`, `brandEmail`, `socialLinks`, dll.
Isi `brandLogo` dengan URL/impor gambar untuk mengganti logo; jika `null`, tampil placeholder teks. Semua nilai sekarang adalah placeholder.

## Konten sementara

- Foto di `src/assets/*.webp` adalah **potongan dari mockup** (resolusi rendah) — ganti dengan foto asli.
- Unit & harga di `src/data/vehicles.ts` adalah contoh.
- Nomor, email, lokasi, tautan sosial/legal = placeholder.

## Rental CMS Admin (frontend demo)

Buka `/admin` (mis. `http://localhost:5173/admin`). Semua halaman memakai **data contoh** (`src/admin/mock.ts`); tidak ada backend, login, atau penyimpanan — tombol simpan hanya menampilkan toast demo. "Hari ini" dibekukan pada 18 Jan 2027 agar tampilan konsisten.

Modul: Dashboard, Inquiry & Booking (+detail), Kalender Unit (harian/mingguan/bulanan), Unit & Inventory (+detail, tambah/edit), Pelanggan, Serah Terima & Pengembalian, Perawatan, Keuangan (Transaksi, Laporan, Biaya), Marketing & Analytics (Overview, SEO + editor artikel, Campaign, Website), Harga & Layanan, Pengguna, Pengaturan Umum. Kode ada di `src/admin/` (dimuat terpisah dari website pelanggan). Screenshot: `docs/screenshots/cms/`.

Screenshot website pelanggan: `docs/screenshots/frontend-v2/`. Dokumen produk/arsitektur: [`docs/README.md`](docs/README.md).
