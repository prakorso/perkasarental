# Alur Sewa v2 — Booking lewat WhatsApp, Dokumen, Serah-Terima, Pengembalian

Status: **Fase 0 (aturan bisnis) — keputusan Owner sudah masuk, siap dibangun UI-nya.**
Pendekatan: alur dan UI dulu dengan data lokal (mode demo); Supabase dan WhatsApp otomatis dipasang di fase integrasi. Semua dibuat siap-pasang.

## 1. Keputusan Owner (final untuk Fase 0)

| # | Topik | Keputusan |
|---|---|---|
| 1 | Hitung sewa | **24 jam sejak jam mulai** (bukan hari kalender). |
| 2 | Denda keterlambatan | Toleransi 30 menit. Setelahnya 10% tarif harian per jam berjalan (dibulatkan ke atas). Telat ≥ 6 jam dari jam selesai = tambah 1 hari penuh. Angka perlu dikalibrasi dengan kondisi pasar. |
| 3 | Sewa > 3 hari | Wajib **jaminan 1 unit motor** (tanpa deposit tunai). |
| 4 | Admin lupa submit pengembalian | Alert ke admin dulu. Tidak ada respons **60 menit** → eskalasi ke Owner. Customer tidak menerima pesan telat sebelum admin menjawab. |
| 5 | Pesan WhatsApp | **Kirim manual** (antrean + tombol salin/buka WA). Struktur disiapkan untuk WA Business API resmi (tinggal pasang). |
| 6 | Ongkos antar | ≤ 5 km gratis; > 5–10 km Rp50.000; > 10–20 km Rp100.000; **> 20 km ditolak dari sistem, dihitung manual**. Tarif dan batas bisa diubah di dashboard. |
| 7 | Titik hitung jarak | Dari **lokasi unit** (tiap unit punya lokasi; unit rekanan bisa di lokasi lain). |
| 8 | Penjemputan saat kembali | Sudah **termasuk** dalam ongkos antar (tidak ada biaya tambahan). Untuk sewa > 3 hari, customer boleh mengantar sendiri ke garasi sambil mengambil motor jaminannya. |
| 9 | Hitung jarak | **Hybrid**: sistem menyediakan estimasi, admin memverifikasi dan mengunci angka final. Integrasi peta otomatis dipasang di fase integrasi. |

Aturan turunan dan asumsi (perlu konfirmasi Owner):
- Unit **selalu diantar ke alamat customer**.
- Ongkos antar adalah pendapatan kita; tidak dibagi ke pemilik unit rekanan kecuali ada kesepakatan lain.
- **Jeda antar-sewa** (waktu cuci/cek unit sebelum disewa lagi) belum diputuskan. Usulan awal 2 jam, dapat diatur per unit. Ini menggantikan pertanyaan D-04 soal serah-terima di hari yang sama.
- Hold (24 jam) tetap berlaku untuk menahan unit sebelum pembayaran/konfirmasi.

## 2. Alur end-to-end

1. **Chat WA** — customer bertanya stok; admin kirim stok/link website.
2. **Syarat & ketentuan** disampaikan; customer setuju.
3. **Form detail tersedia permanen** di alamat `/form-sewa` (tidak dibuat per customer, tidak muncul di Google). Admin mengirim linknya lewat WA setelah customer setuju syarat; customer bisa juga mengisi form permintaan singkat di website. Harga dan daftar unit **satu sumber** dengan form di homepage. Saat form detail dikirim, booking dan **kode unik** (mis. `CUS-0001`) tercipta dan **langsung masuk daftar Inquiry & Booking** — tidak ada menu terpisah. Pelanggan lama dikenali dari nomor WA.
4. **Form booking detail** (link unik sekali pakai, ada masa berlaku): tanggal + **jam** mulai dan selesai, alamat antar + pin lokasi, upload KTP, KK, SIM, persetujuan pemrosesan data. Harga tampil sebagai rincian: sewa + sopir (bila ada) + **estimasi ongkos antar**.
5. **Review admin**: periksa dokumen, verifikasi jarak dan kunci ongkos antar final, cek jaminan motor bila > 3 hari, approve.
6. **Antar unit** ke alamat. **Serah-terima**: admin mencocokkan wajah dengan KTP asli, mengisi checklist kondisi + foto, mencatat jaminan motor.
7. Admin menekan **Approve serah-terima** → muncul **surat pernyataan**; customer menandatangani di layar.
8. Admin menekan **Submit (mulai sewa)**. Waktu mulai tercatat oleh sistem, waktu selesai = mulai + durasi. Status **Aktif**. Baru sekarang pesan WA dijadwalkan.
9. **Pengingat** (antrean pesan): T-3 jam (pengingat), T-1 jam (tawarkan extend), telat (lihat bagian 5).
10. **Pengembalian**: admin submit kondisi + waktu kembali. Hitung denda bila ada, tutup booking, kembalikan jaminan motor.

## 3. Status booking (usulan)

`new_inquiry → under_review → quoted → waiting_payment (hold) → confirmed → docs_review → ready_for_handover → active → returned → completed` serta `cancelled`, `overdue`. Status yang sudah ada tetap dipakai; status baru ditambahkan bertahap. Transisi yang tidak sah ditolak oleh database, bukan hanya oleh layar.

## 4. Aturan uang

- **Sewa**: tarif harian × ceil(durasi jam / 24). Contoh: 2 hari = 48 jam.
- **Ongkos antar**: tier sesuai jarak final yang dikunci admin; di-snapshot per booking.
- **Denda**: telat 45 menit (tarif Rp500.000/hari) = 1 jam dihitung = Rp50.000. Telat 3 jam 10 menit = 4 jam = Rp200.000. Telat ≥ 6 jam = Rp500.000 (1 hari); seterusnya per blok 24 jam dengan aturan yang sama.
- Denda dan potongan tercatat sebagai baris tersendiri dengan alasan dan pencatat; tidak mengubah harga sewa awal.
- Unit rekanan: margin tetap = harga sewa − biaya ke pemilik (lihat DL-60); ongkos antar dan denda tidak dihitung di dalamnya.

## 5. Notifikasi dan perlindungan dari kelalaian admin

Dua waktu dicatat terpisah pada pengembalian:
- `returned_at` — waktu unit sebenarnya kembali (admin dapat mengoreksi, wajib alasan, tercatat siapa dan kapan).
- `recorded_at` — waktu sistem menerima input.
Denda dihitung dari `returned_at`.

Urutan saat lewat jam selesai + toleransi:
1. Sistem membuat **alert untuk admin**: "Unit X belum dicatat kembali — sudah kembali?".
2. Admin menjawab: **Sudah kembali (jam berapa)** → catat pengembalian, tidak ada pesan telat. Atau **Belum kembali** → pesan telat ke customer masuk antrean.
3. Tidak ada jawaban dalam **60 menit** → eskalasi ke Owner (bukan ke customer).
4. Koreksi setelah denda terbentuk tetap bisa dilakukan; denda dihitung ulang, riwayat tersimpan.

## 6. Jaminan motor (sewa > 3 hari)

Dicatat: jenis dan plat motor, nama pemilik (harus cocok dengan customer atau keterangan hubungan), foto, siapa yang memegang, waktu diterima dan dikembalikan. **Risiko dan hal yang perlu diverifikasi** (belum diverifikasi, bukan nasihat hukum): menahan kendaraan/dokumen milik orang lain, kewajiban menjaga motor jaminan, batas klaim bila terjadi kerusakan/kehilangan, dan sah-tidaknya klausul penyitaan. Surat pernyataan harus direview orang yang kompeten sebelum dipakai.

## 7. Data pribadi dan dokumen

- KTP, KK, SIM, alamat, dan pin lokasi = data pribadi sensitif. Disimpan di bucket **privat** (bukan `site-assets`), akses hanya Owner dan hanya lewat link berumur pendek.
- Customer wajib menyetujui pemrosesan data sebelum upload. Aturan retensi (berapa lama disimpan) perlu diputuskan.
- Link form customer: token acak, sekali pakai, berumur pendek, dibatasi laju. Tanpa login.
- Tanda tangan di layar menyimpan: gambar tanda tangan, versi dokumen, hash, waktu, perangkat. Kekuatan hukumnya perlu diverifikasi.

## 8. Fase kerja

| Fase | Isi |
|---|---|
| 0 | Aturan bisnis (dokumen ini) + catatan keputusan |
| 1 | Alur dan status baru, booking dari chat WA, kode customer |
| 2 | Form booking detail (tanggal+jam, alamat antar, upload dokumen, rincian harga, estimasi ongkos antar) |
| 3 | Review dokumen, verifikasi jarak dan kunci ongkos, checklist verifikasi di serah-terima |
| 4 | Surat pernyataan + syarat & ketentuan + tanda tangan layar + PDF |
| 5 | Submit mulai sewa (waktu mulai/selesai tercatat, jaminan motor dicatat) |
| 6 | Antrean notifikasi (T-3 jam, T-1 jam, telat) + template pesan, siap WA API resmi |
| 7 | Pengembalian: submit, alert admin lupa, koreksi dengan jejak audit, hitung denda |
| 8 | Integrasi Supabase (bucket privat, RPC, kolom tanggal+jam), peta otomatis, WA API, tes menyeluruh |

Dampak teknis terbesar: pindah dari rentang tanggal ke rentang **tanggal+jam** pada ketersediaan (`vehicle_blocks`), pencarian bentrok, dan perhitungan harga. Ini dikerjakan di Fase 8 untuk database, sedangkan UI Fase 1–7 memakai model waktu baru lebih dulu.
