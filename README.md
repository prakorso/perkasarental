# Garasi Perkasa — Customer-Facing Rental Website (Frontend Design Only)

**Status:** fase desain frontend (branch `feat/frontend-design-v2`). Hanya UI + data contoh.
**Tidak ada** backend, database, Supabase, WhatsApp API, pembayaran, atau pengiriman data. Tombol "Submit Form" hanya mensimulasikan loading → sukses (demo).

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

Screenshot QA: `docs/screenshots/frontend-v2/`. Dokumen produk/arsitektur: [`docs/README.md`](docs/README.md).
