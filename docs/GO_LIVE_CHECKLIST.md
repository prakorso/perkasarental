# Daftar sebelum live (Perkasa Rent)

Status per 23 Des 2026. Urutan = urutan yang disarankan. Centang setelah dikerjakan.
Label keyakinan: [High] = diverifikasi di sesi ini; [Medium] = berdasarkan praktik umum; [Low] = asumsi, perlu verifikasi.

## A. Blocker: jangan terima customer sungguhan sebelum ini selesai

- [ ] **A1. Review hukum surat pernyataan & S&K.** Teks `draf-0.2` (`docs/legal/SURAT_PERNYATAAN_DRAFT.md`) belum direview siapa pun. Kirim ke penasihat hukum; setelah final, ganti isi di `src/lib/agreement.ts` dan naikkan `AGREEMENT_VERSION` (hash tanda tangan lama tetap menunjuk versi lamanya). [High] belum direview; [Low] apakah tanda tangan di layar cukup sebagai bukti, itu pertanyaan untuk penasihat hukum.
- [ ] **A2. Kebijakan dokumen KTP/KK/SIM.** Saat ini disimpan tanpa batas waktu di bucket privat `rental-docs`; tidak ada penghapusan otomatis. Putuskan: berapa lama disimpan setelah sewa selesai, siapa yang menghapus, dan teks persetujuan data pribadi di form. [Medium] data identitas adalah data pribadi dan UU PDP Indonesia relevan; ini juga perlu masuk review hukum (A1).
- [ ] **A3. Login Owner di produksi.** Supabase → Authentication → URL Configuration: *Site URL* = URL Netlify; *Redirect URLs* = `https://<situs-netlify>/admin` dan `http://localhost:5173/admin`. Lalu uji sendiri: login, "Lupa kata sandi?", atur sandi baru. [High] penyebab gagal reset sebelumnya = Site URL masih localhost:3000.
- [ ] **A4. Aktifkan Leaked password protection.** Supabase → Authentication → Providers/Password security. [High] masih peringatan di advisor keamanan.
- [ ] **A5. Preview Netlify lebih dulu.** Buka deploy preview terbaru (cabang `claude/amazing-hamilton-95ao8m`), cek: homepage → form singkat → form detail `?ref=` → dashboard admin. Baru klik *Publish deploy*. Auto-publish sengaja dimatikan. Env var yang harus ada: `VITE_SUPABASE_URL`, `VITE_SUPABASE_PUBLISHABLE_KEY`, `VITE_RENTAL_FLOW=db`.

## B. Keputusan bisnis (saya sudah pakai asumsi; ubah bila salah)

| # | Keputusan | Asumsi sekarang | Dampak bila beda |
|---|---|---|---|
| B1 | Jeda antar-sewa | 2 jam setelah jam selesai | Satu fungsi DB (`vehicle_blocks_set_until`) + konstanta `DEFAULT_BUFFER_MIN` |
| B2 | Jaminan motor (>3 hari) | 1 motor, tanpa nominal & tanpa uang deposit | Tambah nominal/ketentuan di form jaminan + teks surat |
| B3 | Tarif keterlambatan | Toleransi 30 menit, lalu 10% tarif harian per jam; ≥6 jam = +1 hari | Rumus `lateFee` di `src/lib/rental.ts` + S&K |
| B4 | Hold unit | 24 jam (status Hold) | Satu angka di `sync_booking_block` |
| B5 | Ongkos antar | ≤5 km gratis, >5–10 Rp50rb, >10–20 Rp100rb, >20 km manual | `DEFAULT_DELIVERY_TIERS` + teks form |
| B6 | Pembayaran | Offline saat serah-terima; dicatat admin di Keuangan; tanpa deposit uang | Perlu rancangan ulang bila mau online |

## C. Uji yang belum pernah dilakukan (hanya bisa dengan perangkat nyata)

- [ ] **C1. HP & tablet sungguhan** (Android Chrome + iPhone Safari): buka `/admin`, daftar booking, modal detail, Kalender. Layout sudah diuji di emulasi 360–1180 px, bukan perangkat nyata.
- [ ] **C2. Tanda tangan dengan jari** di HP/tablet (kanvas): garis tersimpan, tombol Simpan aktif, gambar muncul lagi setelah reload.
- [ ] **C3. Unggah dokumen dari kamera HP** di form customer (foto besar ≤5 MB; coba foto 8 MB untuk melihat pesan penolakan).
- [ ] **C4. WhatsApp sungguhan:** klik "Kirim lewat WhatsApp" di antrian; pastikan pesan terisi dan benar. Sandbox saya memblokir wa.me jadi belum pernah diuji.
- [ ] **C5. Satu sewa percobaan penuh** dengan unit & nomor Anda sendiri: form → review → hold → konfirmasi → serah-terima (tanda tangan) → mulai → kembali → bayar → selesai. Hapus datanya setelah itu (lihat D2).

## D. Operasional

- [ ] **D1. Admin tambahan:** hanya Owner yang ada di `admin_users`. Halaman Pengguna masih contoh; tambah staf lewat dashboard Supabase (Auth user + baris `admin_users`) bila perlu. Hati-hati: setiap admin melihat semua data, termasuk dokumen identitas.
- [ ] **D2. Bersihkan data uji sebelum live:** pastikan tabel `bookings`, `customers`, `payments`, `expenses`, `maintenance_records` dan bucket `rental-docs` kosong (saat ini kosong). Setelah tes sendiri (C5), hapus lewat SQL editor + Storage dashboard.
- [ ] **D3. Backup:** Supabase paket gratis tidak menjamin backup harian [Medium, ini perlu diverifikasi di paketmu]. Putuskan paket/ekspor berkala karena data pembayaran dan dokumen identitas ada di sini.
- [ ] **D4. Kunci publik & batas laju:** kunci publishable memang publik; keamanan ada di RLS dan RPC (sudah diuji). Form publik sudah punya honeypot + pembatas laju di DB. Pantau tab *Logs* Supabase minggu pertama.

## E. Belum dibangun (tidak menghalangi live, tapi ketahui batasnya)

- Marketing & Analytics, halaman Harga & Layanan, Pengguna, Pengaturan Umum: masih contoh.
- Notifikasi WhatsApp otomatis (WhatsApp Business API) dan integrasi Google Maps: di luar cakupan; pengiriman WA masih manual lewat tautan wa.me.
- Ekspor laporan, kuitansi, hapus/gabung pelanggan duplikat.
- Sewa Terlambat memperpanjang tampilan publik tetapi tidak memblokir admin mengonfirmasi booking lain di unit yang sama (sengaja; admin yang memutuskan).
