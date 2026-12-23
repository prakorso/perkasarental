# Decision Log

Chronological record of decisions. Entries are never edited; supersession is a new entry. Open items live in [OPEN_QUESTIONS](OPEN_QUESTIONS.md).

## Owner decisions (confirmed in conversation)

| ID | Date | Decision | Source |
|---|---|---|---|
| DL-01 | 2026-12-15 | The "MKT Dashboard" screenshot is the visual reference for the business selector and sidebar navigation. **The screenshot has not been received by the documentation author**, so this reference is not yet applied (see D-19). | Architecture alignment brief |
| DL-02 | 2026-12-15 | The Rumah123 application is a **technical reference** for a lightweight React + Supabase + Netlify architecture. | Alignment brief |
| DL-03 | 2026-12-15 | Garasi Perkasa is a **separate application** from Perkasa Motors Trading. | Alignment brief |
| DL-04 | 2026-12-15 | A dedicated GitHub repository, Netlify site and Supabase project are created for Garasi Perkasa. (Naming and ownership remain D-02.) | Alignment brief |
| DL-05 | 2026-12-15 | Separate admin authentication is acceptable for MVP. | Alignment brief |
| DL-06 | 2026-12-15 | Each physical vehicle is an individual record, not a model quantity. | Alignment brief |
| DL-07 | 2026-12-15 | Initial booking requests do **not** automatically block availability. | Alignment brief |
| DL-08 | 2026-12-15 | Temporary holds and confirmed bookings block overlapping dates under their own rules. | Alignment brief |
| DL-09 | 2026-12-15 | The public website is a lightweight one-page landing with vehicle detail modals and a simple booking form. | Alignment brief |
| DL-10 | 2026-12-15 | Garasi Perkasa OS has four integrated modules (Website Management, Rental Operations, Finance OS, Marketing Analytics) and one dashboard; it keeps its own data and its own finance ledger, separate from Perkasa Motors. | Master instruction |
| DL-11 | 2026-12-15 | Documentation and owner approval come before any implementation; Phase 1 does not start automatically. | Master instruction |
| DL-12 | 2026-12-15 | Out of scope: marketplace, customer accounts, payment gateway, full AI chatbot, complex finance integration with Perkasa Motors, mobile application. | Alignment brief |

## Technical and documentation decisions made by the author (**Proposed**, pending owner approval)

| ID | Decision | Rationale | Status |
|---|---|---|---|
| DL-20 | ADR-001: Vite React SPA with Netlify edge snapshot injection; Next.js as fallback | See [SYSTEM_ARCHITECTURE](../architecture/SYSTEM_ARCHITECTURE.md#3-technology-decision-adr-001-proposed) | Proposed |
| DL-21 | Store vehicle blocks as time ranges and make the rental-day rule configuration | D-04 is unresolved; avoids a migration when decided | Proposed |
| DL-22 | Immutable double-entry ledger with posting rules from the start of Finance (Phase 4) | Traceability and liability treatment of deposits | Proposed |
| DL-23 | First-party analytics collector in addition to GA4, GTM and Meta | Dashboard independence from third-party API access and quotas | Proposed |
| DL-24 | Roadmap adjustments RA-1 to RA-5 in [DEVELOPMENT_ROADMAP](../roadmap/DEVELOPMENT_ROADMAP.md#roadmap-adjustments-to-the-suggested-structure) | Dependencies discovered during audit | Proposed |
| DL-25 | Requirements, traceability and phase plans are generated from one data source so identifiers remain consistent | Consistency | Applied to documentation only |

## Corrections and supersessions

| ID | Date | Entry |
|---|---|---|
| DL-30 | 2026-12-15 | **Correction of an earlier assumption.** The first brief described the reference dashboard as a vehicle-trading dashboard. Evidence shows `lplgp.netlify.app` is the Rumah123 LPWA landing-page builder (see [audit](../garasi-perkasa-architecture-audit.md)). The trading admin is `perkasamotors.id/admin` (Next.js, login-gated, not inspected). |
| DL-31 | 2026-12-15 | **Supersession.** [garasi-perkasa-architecture-alignment.md](../garasi-perkasa-architecture-alignment.md) is superseded by the PRD where they differ: its scope was a rental website with booking only, its MVP estimate (41 to 61 days) covered that narrower scope, it stored availability as dates (now time ranges), and its stack was stated as recommended without the S-1 gate. Its hold, overlap and availability design is retained and refined in the PRD. Both earlier documents remain unmodified as history. |
| DL-32 | 2026-12-15 | **Fact.** The documentation branch `docs/garasi-perkasa-os-prd` is cut from `claude/amazing-hamilton-95ao8m`, which is currently the repository's only other branch and its default branch; no `main` exists. |

## Scope change requested by the owner (2026-12-15, after PRD draft)

| ID | Decision | Effect |
|---|---|---|
| DL-40 | **Owner asked to execute immediately** with a first slice: a rental landing page showing units, "starting from" prices and with-driver prices, plus a registration form that **opens WhatsApp** where admin continues with documents. This overrides "wait for PRD approval" for this slice only; the PRD itself stays unapproved and Phases 1 to 7 are not authorized. | Branch `feat/landing-page-v1`, static React app, no backend yet |
| DL-41 | The booking form sends a prefilled WhatsApp message with a client-generated lead code. It does **not** create a booking record, so RENT-013 (server-stored request) is **not** satisfied by this slice. Availability, holds and quotes are not enforced. Estimates are indicative. | Interim conversion path; replaced by `submit-booking` in Phase 3 |
| DL-42 | Vehicle data and prices live in `src/data/vehicles.sample.ts` as **sample data**, flagged with an on-page banner. Prices are illustrative, not approved. | Must be replaced before any public launch; later moves to the database (D-21) |
| DL-43 | The WhatsApp number comes from `VITE_WHATSAPP_NUMBER`; none is committed. The form is disabled until it is set. | Owner supplies number |

## Fase desain frontend v2

| ID | Keputusan | Catatan |
|---|---|---|
| DL-44 | Fase ini hanya desain frontend dengan data mock; berhenti setelah QA frontend. | Atas instruksi owner. Tidak ada backend tanpa persetujuan eksplisit. |
| DL-45 | Branding belum final; semua identitas dipusatkan di `src/config/brand.ts`, logo placeholder berbasis teks. | Nama "Garasi Perkasa" di config hanyalah nama kerja sementara. |
| DL-46 | Pembukaan WhatsApp dari form (DL-41/DL-43) dan modal detail unit dari v1 dihapus; tombol form "Submit Form" hanya demo. | Mengikuti brief baru; integrasi WhatsApp menunggu fase berikutnya. |

## Fase Rental CMS Admin (frontend)

| ID | Keputusan | Catatan |
|---|---|---|
| DL-47 | CMS Admin dibangun sebagai bagian aplikasi Vite/React yang sama di bawah `/admin`, dimuat lazy (code-split); tanpa library routing baru (router mini berbasis History API). | Tidak mengubah stack. Dapat dipisah ke repo/deploy sendiri nanti sesuai arsitektur (repo/Netlify/Supabase terpisah) tanpa menulis ulang halaman. |
| DL-48 | Grafik dibuat dengan SVG sendiri, tanpa library chart. | Menghindari dependensi baru untuk fase demo. Dapat diganti nanti. |
| DL-49 | Marketing hanya satu menu sidebar dengan 4 tab; tidak ada menu Tracking & Integration. | Sesuai brief owner. |
| DL-50 | Booking Under Review/Quoted tidak memblokir kalender; Waiting Payment = hold; Confirmed ke atas = blok. | Konsisten dengan keputusan produk sebelumnya. |

## Fase backend (mulai Tahap 1–2)

| ID | Keputusan | Catatan |
|---|---|---|
| DL-51 | Backend memakai project Supabase baru `perkasarent.id` (terpisah dari Finance Plan dan Perkasa Motors). | Atas arahan owner. Project lain tidak disentuh. |
| DL-52 | `anon` tanpa hak tabel; satu-satunya pintu publik adalah RPC `submit_inquiry`. Akses data lewat allowlist `admin_users` + RLS. | Peringatan advisor 0028/0029 untuk `submit_inquiry` dan `is_admin` disengaja. |
| DL-53 | Katalog website masih statis; inquiry menyimpan nama unit sebagai teks (`requested_vehicle`). | Katalog berbasis database menyusul di Tahap 3. |
| DL-54 | Pembatasan spam saat ini: honeypot + maks 5 inquiry/nomor/jam. CAPTCHA belum ada. | Perlu dipertimbangkan sebelum website publik. |
| DL-55 | Katalog unit & harga dari database (`vehicles`); publik hanya lewat `get_public_vehicles()` (tayang + tersedia, tanpa plat/catatan). Gagal dimuat ⇒ pesan, bukan harga contoh. | Tahap 3 bagian 1. Menggantikan DL-53. |
| DL-56 | Ketersediaan: inquiry tidak memblokir; HOLD (status `waiting_payment`, 24 jam) dan BOOKING (`confirmed/active/overdue`) memblokir tanggal unit lewat `vehicle_blocks` + exclusion constraint. Hold kedaluwarsa dilepas "lazy" saat dashboard dibuka. | PRD 16.2/16.3; durasi hold 24 jam masih ASUMSI (A-04/D-05). |
| DL-57 | Rentang tanggal INKLUSIF `[mulai, selesai]` (sama dengan perhitungan harga). Mengembalikan unit tanggal X dan menyewakannya lagi tanggal X dianggap bentrok. | Perlu keputusan D-04 (sewa 24 jam/jam serah-terima, buffer) sebelum aturan ini final. |
| DL-58 | Website memperingatkan tanggal terisi tetapi tetap mengizinkan kirim permintaan (PRD Decision 7: request bukan reservasi). | Bisa diubah menjadi pemblokiran jika owner menginginkan. |

| DL-59 | Unit rekanan (rent-to-rent) = baris `vehicles` biasa dengan `ownership='partner'`, `partner_id`, dan `partner_cost_per_day` (biaya tetap per hari hasil negosiasi per unit). Unit sekali-pakai per booking dibuat sebagai unit rekanan tidak dipublikasikan. | Satu jalur ketersediaan/blok tanggal untuk semua unit; tidak ada tabel paralel. |
| DL-60 | Biaya ke pemilik di-snapshot per booking (`partner_cost_total` = biaya/hari × hari inklusif, bisa di-override manual). Margin = harga deal − biaya, dihitung (tidak disimpan). Ganti tarif unit tidak mengubah booking lama. | Laporan komisi tetap benar walau tarif berubah. |
| DL-61 | Confirm pada unit rekanan wajib `owner_confirmed_at` (Hold boleh tanpa). Setelah `partner_paid_at` terisi, unit booking tidak bisa diganti. | Mencegah menjanjikan unit yang pemiliknya belum setuju. |
| DL-62 | Unit rekanan tampil di website seperti unit biasa; identitas rekan, biaya, dan plat tidak pernah ada di RPC publik. Syarat: foto asli, serah-terima/inspeksi sama dengan unit sendiri. Aspek legal/asuransi sewa-ulang BELUM diverifikasi (perlu dicek). | Keputusan pemilik; klaim "dicek sebelum diserahkan" harus tetap benar. |

| DL-63 | Sewa dihitung **24 jam sejak jam mulai** (tanggal+jam), bukan hari kalender. Menggantikan DL-57 (inklusif tanggal) saat migrasi Fase 8. | Keputusan Owner. Jeda antar-sewa belum diputuskan (usulan 2 jam). |
| DL-64 | Denda: toleransi 30 menit; 10% tarif harian per jam berjalan; ≥ 6 jam = tambah 1 hari penuh. | Persetujuan Owner; angka perlu dikalibrasi dengan pasar. |
| DL-65 | Sewa > 3 hari wajib jaminan 1 unit motor, tanpa deposit tunai. | Aspek hukum penahanan kendaraan perlu diverifikasi. |
| DL-66 | Pengembalian: `returned_at` (dapat dikoreksi admin dengan alasan) terpisah dari `recorded_at`. Telat → alert admin dulu; eskalasi ke Owner setelah 60 menit; pesan telat ke customer hanya setelah admin menyatakan belum kembali. | Mencegah customer menerima notifikasi telat karena admin lupa input. |
| DL-67 | Pesan WhatsApp: antrean + kirim manual; struktur siap WA Business API resmi. | Tidak memakai layanan tidak resmi (risiko nomor diblokir). |
| DL-68 | Ongkos antar: ≤5 km gratis; >5–10 km Rp50.000; >10–20 km Rp100.000; >20 km ditolak sistem (manual). Dihitung dari lokasi unit; penjemputan kembali sudah termasuk. Hybrid: estimasi sistem, admin mengunci angka final. | Tarif/batas dapat diubah di dashboard; di-snapshot per booking. |
| DL-69 | Dokumen KTP/KK/SIM disimpan di bucket privat; form customer via link sekali pakai berumur pendek. Surat pernyataan dan klausul denda/jaminan harus direview pihak kompeten. | Data pribadi sensitif; kekuatan hukum tanda tangan layar perlu verifikasi. |
| DL-70 | Daftar Inquiry & Booking memakai 3 tab: **Inquiry** (new_inquiry, under_review, quoted, hold), **Booking** (confirmed → docs_review → ready_for_handover → active → overdue → returned), **Selesai** (completed, cancelled). Pembayaran dilakukan offline saat serah-terima; tidak ada status "menunggu bayar" sebagai syarat. | Permintaan Owner. Form detail yang masuk tetap di tab Inquiry sampai admin menyetujui (usulan; menunggu konfirmasi). |
| DL-71 | Form (website dan detail): pilih tanggal mulai → muncul jam mulai; tanggal selesai saja, jam selesai = jam mulai. Hitung hari = selisih tanggal (10→12 Jan = 2 hari), minimal 1 hari. Menggantikan hitungan inklusif di harga website. | Konsisten dengan DL-63 (blok 24 jam). Ketersediaan di database masih berbasis tanggal inklusif sampai Fase 8. |
| DL-72 | `bookings.start_time` + parameter `p_start_time` pada `submit_inquiry` (migrasi 20261220000005, sudah diterapkan). | Jam mulai tersimpan dari form website. |
| DL-73 | Selama alur sewa v2 masih prototipe, inquiry website dan daftar Inquiry & Booking memakai penyimpanan lokal walau Supabase terpasang (unit, pengaturan tetap dari database). Saklar `VITE_RENTAL_FLOW=db` mengaktifkan jalur database lama; dinyalakan setelah Fase 8. | Menghindari dua daftar berbeda (kartu "data langsung" vs daftar tab). |
| DL-74 | Review dokumen (KTP/KK/SIM) per dokumen: Sesuai / Tidak sesuai; semua Sesuai ⇒ dokumen disetujui otomatis. "Tidak sesuai" ⇒ admin menulis alasan dan meminta unggah ulang lewat link yang sama (record tetap satu). Mulai sewa (Aktif) wajib centang verifikasi serah-terima (wajah cocok KTP asli, dokumen asli diperiksa). | Fase 3. Prototipe menyimpan file di IndexedDB browser; Fase 8 memakai bucket privat + link berumur pendek. |

## DL-75 — Surat pernyataan: draf, tanda tangan layar, syarat mulai sewa (Fase 4)
- Teks surat & T&C (`src/lib/agreement.ts`) adalah **DRAF versi `draf-0.2`, belum direview hukum**; angka (toleransi, denda, jaminan, ongkos antar) diambil dari konstanta aturan, bukan diketik ulang.
- Tanda tangan digambar di layar (canvas) saat serah-terima; yang disimpan: gambar, versi teks, SHA-256 isi surat, waktu (WIB), user-agent. Kekuatan hukum tanda tangan elektronik **perlu verifikasi**.
- Status Aktif (mulai sewa) kini mensyaratkan surat sudah ditandatangani. Cetak/simpan PDF lewat dialog cetak browser (tanpa dependensi baru).
- Customer dapat membaca T&C dari form detail sebelum menyetujui.

## DL-76 — Fase 5: jaminan motor & konfirmasi mulai sewa
- Jaminan (sewa >3 hari) dicatat lewat form: merek/tipe, plat, nama pemilik STNK, kondisi, foto opsional, "STNK asli diperiksa". Wajib sebelum Siap Serah-Terima.
- "Submit: mulai sewa" membuka konfirmasi (jam mulai = saat ditekan, jam selesai dihitung ulang, jaminan, total yang diterima).
- Status Selesai ditolak selama jaminan belum dicentang "dikembalikan ke customer".
- Tidak ada deposit tunai (keputusan Owner DL-65). Surat pernyataan ditunda penyusunannya; kerangka teknis sudah ada.

## DL-77 — Fase 6: antrian notifikasi WhatsApp
- Jadwal (fungsi murni `src/lib/notify.ts`): pesan "sewa dimulai", T-3 jam, T-1 jam ("mau diperpanjang?"), terlambat, dan terima kasih. Pesan sudah dikirim/dilewati tidak muncul lagi.
- Sesuai aturan Owner: pesan terlambat HANYA masuk antrian setelah admin menekan "Belum kembali"; sebelum itu hanya admin yang diingatkan (kartu kuning).
- Pengiriman manual (tombol membuka wa.me dengan pesan terisi, Salin, Lewati). `WaSender` adalah titik sambung WhatsApp Business API resmi; aturan jadwal tidak berubah saat diganti.
- Antrian dihitung ulang tiap 30 detik saat halaman admin terbuka. Belum ada pengiriman otomatis di latar belakang (butuh server + WA API, Fase 8). Isi pesan belum direview Owner.

## DL-78 — Fase 7: alur pengembalian
- Peringatan admin pada jam selesai + 30 menit; **eskalasi ke Owner** 60 menit setelahnya bila admin belum bertindak (`returnAlert`). Admin memilih "Belum kembali" (status Terlambat, pesan terlambat masuk antrian) atau "Sudah kembali: catat".
- Waktu kembali yang diinput = waktu sebenarnya (bukan waktu klik); ditolak bila sebelum sewa dimulai atau di masa depan. Denda disimpan saat submit.
- Koreksi waktu kembali: wajib alasan, tercatat (dari → ke, alasan, kapan), denda dihitung ulang, tidak mengirim pesan ke customer.
- Batasan: eskalasi hanya tampil di layar admin yang terbuka; belum ada notifikasi push/WA ke Owner (Fase 8, butuh server). Peran Owner vs admin belum dibedakan di prototipe lokal.

## DL-79 — Dashboard untuk HP & tablet (dipakai saat serah-terima)
- Daftar Inquiry & Booking berupa kartu di layar ≤1100px (status & nilai terlihat tanpa menggeser tabel); filter dilipat di tombol "Filter".
- Modal detail: tidak lagi melebar keluar layar; di HP stepper hanya menampilkan langkah sekarang, tombol aksi satu kolom penuh (aksi utama di atas), target sentuh ≥42px.
- Surat pernyataan: di layar kecil dibaca satu alur scroll, kolom tanda tangan 200px.
- Tombol "Tambah Booking Manual" (demo, tidak tersambung) dan catatan kaki dihapus agar sederhana.
- Belum diuji di perangkat nyata (tanda tangan jari, Safari iOS).

## DL-80 — Netlify dikunci sampai Fase 8
- `netlify.toml` memakai `ignore = "exit 0"`: semua build otomatis dilewati. Alasan: alur sewa v2 masih lokal (localStorage); bila terbit, inquiry pengunjung tidak sampai ke admin.
- Membuka kunci: hapus baris `ignore` setelah Fase 8 dan `VITE_RENTAL_FLOW=db` aktif.

## DL-81 — Audit tampilan HP/tablet seluruh halaman admin
- Audit otomatis 7 lebar layar (360–1180px) × 16 halaman: tidak ada overflow horizontal; masalah tampilan diperbaiki: lonceng/akun pindah ke bar atas (tidak lagi memakan satu baris sendiri), tab tidak terpotong, semua tabel DataTable menjadi kartu berlabel di ≤760px, daftar booking berupa kartu di ≤1360px.
- Catatan: halaman "Serah Terima" di sidebar masih data contoh (BK-2702) dan belum tersambung ke alur sewa v2.

## DL-82 — Halaman "Serah Terima" (data contoh) dihapus
- Menu, rute, dan halaman `Handover` dihapus: serah-terima dilakukan di detail booking (Inquiry & Booking) lewat verifikasi, jaminan, tanda tangan, dan Submit. Tautan notifikasi contoh dialihkan ke Inquiry & Booking.

## DL-83 — Kunci Netlify dibuka untuk publish sebelum Fase 8
- Kunci `ignore` dihapus atas permintaan Owner. Syarat: `VITE_RENTAL_FLOW=db` dipasang di Netlify, sehingga form homepage menyimpan inquiry ke Supabase (jalur lama), bukan ke browser pengunjung.
- Auto publishing Netlify tetap berhenti: deploy dibangun lalu dicek di URL preview sebelum "Publish deploy".
- Alur v2 (dokumen, jaminan, tanda tangan, antrian WA) dan `/form-sewa` belum tersambung ke database sampai Fase 8.

## DL-84 — Reset kata sandi Owner
- Tautan reset dari Supabase membawa pengguna ke "Site URL" di Supabase (default localhost:3000). Site URL & Redirect URLs harus diisi URL situs asli.
- Login admin kini punya "Lupa kata sandi?" (kirim tautan ke email) dan layar "Atur kata sandi baru" (min 10 karakter) saat tautan dibuka. Kata sandi tidak pernah lewat Claude.

## DL-85 — Fase 8a: kolom & status alur v2 di database (DITERAPKAN)
- Migrasi `20261221000001..3`: status `docs_review`, `ready_for_handover`, `returned`; kolom alur v2 di `bookings` (start_at/end_at, tarif, alamat, jarak, ongkos, dokumen, review, tanda tangan, jaminan, pengembalian, notif, dll.); kode pelanggan `CUS-0001`; **token form acak (`form_token`, 122 bit)** menggantikan kode booking di link form.
- Kode booking di database tetap `BK-XXXXXX` (acak). Prefix `RN-` hanya milik prototipe lokal.
- Tanggal lama diturunkan otomatis dari start_at/end_at (WIB) agar blok ketersediaan tetap bekerja; status ready_for_handover/docs_review ikut menahan unit. Biaya mitra dihitung per blok 24 jam.
- `submit_inquiry` mengisi start_at/end_at dan tarif dari katalog di server.
- Diuji (di-rollback): inquiry → start_at/end_at benar, tarif 450000/300000, token 32 hex, CUS-0001, blok unit ada saat docs_review dan lepas saat returned. Data uji lama (BK-3418EC) dihapus atas persetujuan Owner.
- Advisor keamanan: peringatan RPC publik bersifat disengaja; "Leaked password protection" belum aktif (setelan dashboard Supabase, disarankan diaktifkan).

## DL-86 — Fase 8b: penyimpanan dokumen privat (DITERAPKAN)
- Bucket `rental-docs` PRIVAT, maks 5 MB, hanya JPG/PNG/WEBP/PDF. Customer (anon) hanya bisa MENGUNGGAH ke `<form_token>/<ktp|kk|sim>-<8hex>.<ext>` selama dokumen booking belum disetujui; maks 12 file per token; tidak bisa membaca, menimpa, atau menghapus. Owner membaca lewat tautan bertanda tangan 5 menit.
- Diuji di SQL sebagai peran anon: unggah valid lolos; token salah, nama file aneh, bucket lain ditolak; anon tidak bisa membaca. Diuji lewat HTTP: token salah ditolak (403), daftar file anon kosong. Unggah sukses lewat HTTP belum diuji end-to-end agar tidak meninggalkan file uji (file di storage tidak bisa dihapus lewat SQL).
- Kode klien: `src/lib/docStorage.ts` (aturan nama sama dengan database, diuji) dan `src/admin/docAccess.ts`. Belum dipakai UI sampai 8d.
- Kebijakan lama simpan dokumen masih belum diputuskan.

## DL-87 — Fase 8c: pintu publik form customer (DITERAPKAN)
- RPC `get_rental_form(token)`, `submit_rental_form(...)`, `attach_rental_docs(token, docs)`; anon tetap tanpa akses tabel. Akses lewat token acak, bukan kode booking.
- Urutan klien: (1) kirim data → dapat token, (2) unggah KTP/KK/SIM ke folder token, (3) lampirkan path ke booking (server memeriksa file benar-benar ada, milik token ini, dan lengkap 3 jenis).
- Jadwal & unit hanya bisa diubah customer selama status inquiry/under_review/quoted; setelah itu hanya alamat/peta/catatan/dokumen. Form tertutup setelah dokumen disetujui atau booking mulai berjalan.
- Diuji sebagai peran anon (di-rollback): booking baru, ambil data, lampir tanpa file ditolak, lampir dengan file lolos, path milik token lain ditolak, token salah ditolak, tanpa persetujuan ditolak, sewa 0 hari ditolak, anon tidak bisa membaca tabel, token acak → null.
- Klien: `src/lib/rentalFormApi.ts` (belum dipakai UI sampai 8d). Catatan: tanda `RN-xxxx` di UI lokal akan menjadi `BK-xxxx` saat mode database.

## DL-88 · Fase 8d: store alur sewa tersambung ke Supabase
- `rentalStore` tetap cache sinkron; bila `VITE_RENTAL_FLOW=db` data dimuat dari DB (polling 30 dtk + saat tab aktif), perubahan ditulis write-through (optimistis; bila server menolak, data dimuat ulang + toast galat). Modul: `src/admin/rentalRemote.ts`.
- Tautan form customer memakai token acak (`?ref=<32 hex>`); form memuat prefill lewat `get_rental_form`, kirim lewat `submit_rental_form` → unggah KTP/KK/SIM → `attach_rental_docs`. Jadwal/unit dikunci setelah tahap quoted.
- Tanda tangan & foto jaminan diunggah ke bucket privat `rental-docs` (path `admin/{booking}/…`), dilihat lewat signed URL.
- Teruji: customer (browser, DB asli) form baru → 3 dokumen terunggah → booking `new_inquiry` benar; token valid → prefill; token palsu → "tautan tidak berlaku". Sisi admin diuji di browser dengan akun admin sementara (dibuat atas izin user, dihapus setelahnya): login, daftar, Under Review→Quoted→Hold→Confirmed, review dokumen, kunci jarak, verifikasi serah-terima, tanda tangan (file tersimpan & tampil lagi setelah reload), Aktif, Dikembalikan, Selesai; semua tersimpan di DB dan bertahan setelah reload. Data uji, file storage, dan akun sementara dihapus. Tes lanjutan (akun sementara kedua, dihapus): sewa 5 hari → Selesai diblokir tanpa catatan jaminan, tanpa verifikasi serah-terima, dan sebelum jaminan dikembalikan; foto jaminan terunggah; booking kedua di unit & jadwal sama ditolak saat Hold (pesan jelas, status DB tetap Quoted). Belum teruji: perangkat sentuh nyata/Safari.

## DL-89 · Fase 8e: ketersediaan unit per jam + jeda 2 jam
- `vehicle_blocks` kini punya `start_at`, `end_at`, `blocked_until` (= end_at + 2 jam untuk hold/booking, dihitung server). Exclusion constraint memakai `tstzrange(start_at, blocked_until)`, bukan rentang tanggal. Sewa selesai 10:00 → sewa berikut boleh mulai 12:00 hari yang sama (sebelumnya sehari penuh terblokir).
- `get_unavailable_ranges` tetap mengembalikan `start`/`end` (tanggal, kompatibel klien lama) dan menambah `startAt`/`endAt` (WIB, termasuk jeda). Form website membandingkan menurut jam bila jam mulai sudah dipilih; peringatan tetap hanya imbauan (inquiry tidak memblokir).
- Diuji di DB (rollback): mulai 11:00 setelah sewa berakhir 10:00 ditolak; 12:00 diterima; hold/booking batal melepas blok; RPC publik mengembalikan jam. Pesan bentrok memuat jadwal + "termasuk jeda 2 jam".
- Asumsi: jeda 2 jam belum dikonfirmasi Owner (bisa diubah di satu fungsi). Sewa Aktif/Terlambat yang lewat jadwal tetap tampil terisi di website sampai kembali (migrasi 20261221000007, hanya tampilan publik; constraint admin tetap statis). `LiveInquiries.tsx` (daftar lama) dihapus.

## DL-90 · Kalender Unit dari database
- Saat `VITE_RENTAL_FLOW=db`, Kalender Unit membaca `vehicle_blocks` aktif (hold + booking + perawatan) dan daftar `vehicles` (muat ulang 30 dtk). Mode demo tetap memakai data contoh. Kode: `src/admin/calendarData.ts`.
- Sewa Aktif yang lewat jadwal diperpanjang sampai hari ini dan berwarna Terlambat. Acara yang beririsan hari (serah-terima di hari yang sama) ditaruh di lajur terpisah. Klik acara booking membuka daftar Inquiry & Booking.
- Teruji di browser dengan akun admin sementara (dihapus): 2 booking serah-terima sehari + 1 hold di unit lain tampil benar; tanpa overflow di 390px. Belum ada UI untuk menambah blok perawatan/pemakaian pemilik (kolom `note` dipakai sebagai judul).

## DL-91 · Dashboard dari data asli
- Saat `VITE_RENTAL_FLOW=db`, Dashboard memakai `DashboardLive` (data store alur sewa): permintaan bulan ini, unit disewa & utilisasi (unit Aktif/Terlambat ÷ unit katalog), tren permintaan 6 bulan, distribusi status, jadwal hari ini, booking terbaru, dan kartu "Perlu Tindakan" (permintaan baru, dokumen perlu review, unit lewat jam kembali, siap serah-terima).
- Pendapatan = ESTIMASI dari sewa yang sudah dikembalikan (tarif × hari + ongkos antar + denda). Pembayaran, biaya operasional, dan laba TIDAK dicatat di sistem (pembayaran offline), jadi kartu keuangan contoh dan delta "vs bulan lalu" tidak ditampilkan di mode database. Modul Keuangan lain masih contoh.
- Utilisasi memakai jumlah unit katalog publik (tidak menghitung unit perawatan). Teruji di browser dengan akun admin sementara (dihapus) + 3 booking uji (dihapus).

## DL-92 · Halaman Pelanggan dari database
- Saat `VITE_RENTAL_FLOW=db`, Pelanggan membaca tabel `customers` (kode `CUS-xxxx`, nama, WhatsApp, status, catatan) dan menghitung jumlah sewa/total sewa (estimasi, dari sewa yang sudah kembali) dari store alur sewa. Status dan catatan internal bisa diedit dan tersimpan ke DB; nama/WhatsApp tidak diedit di sini (berasal dari form). Mode demo tetap data contoh.
- Teruji di browser dengan akun admin sementara (dihapus): daftar, detail + riwayat, ubah status VIP + catatan tersimpan di DB; tanpa overflow di 390px. Belum ada: hapus/gabung pelanggan duplikat, ekspor, email pelanggan (kolom ada tapi belum diisi form).

## DL-93 · Perawatan unit dari database
- Tabel baru `maintenance_records` (kode MT-xxxx, unit, jenis, tanggal mulai/selesai, bengkel, biaya, status scheduled/in_progress/done/cancelled, servis berikutnya tanggal/km, catatan; RLS hanya admin). Perawatan Terjadwal/Berlangsung membuat blok `maintenance` (seluruh hari) di `vehicle_blocks`; Selesai/Dibatalkan melepasnya. Bentrok dengan hold/booking (termasuk jeda 2 jam) ditolak oleh database.
- UI: `MaintenanceLive` (jadwalkan/ubah, status, biaya, pengingat servis berikutnya, "Akan datang"); status "Terlambat" diturunkan di tampilan (selesai-tanggal lewat tapi belum Selesai). Kalender Unit otomatis menampilkan blok perawatan.
- Teruji di DB (rollback) dan browser dengan akun admin sementara (dihapus): bentrok ditolak dengan pesan jelas, jadwal valid menahan unit & tampil di kalender, menyelesaikan melepas blok dan memunculkan pengingat; tanpa overflow di 390px. Catatan: biaya perawatan belum otomatis masuk modul Keuangan (masih contoh); status unit di katalog publik tidak diubah otomatis (cukup lewat blok).

## DL-94 · Modul Keuangan dari database
- Tabel baru `payments` (TX-xxxx; jenis sewa/antar/denda/tambahan/refund; metode tunai/transfer/qris; tanggal bayar) dan `expenses` (EX-xxxx; kategori; unit opsional), RLS hanya admin, TANPA hak DELETE (koreksi lewat Refund/ubah agar jejak tidak hilang). Dasar kas.
- Keputusan yang saya ambil (perlu konfirmasi Owner): (1) tidak ada jenis "Deposit" karena aturan >3 hari memakai jaminan motor, bukan uang; (2) tidak ada kolom "verifikasi" karena pembayaran dicatat admin sendiri saat serah-terima/pengembalian; (3) biaya perawatan tidak dicatat dua kali: Laporan mengambil `maintenance_records` berstatus Selesai (menurut tanggal mulai) dan kategori "Perawatan" dihapus dari Biaya Operasional; (4) booking baru muncul di "Belum lunas" setelah status Siap Serah-Terima (tagihan = tarif×hari + ongkos antar + denda).
- UI: `FinanceLive` (Transaksi + "Catat bayar" dengan prefill sisa tagihan, Laporan 6 bulan + komposisi biaya + delta vs bulan lalu, Biaya). Dashboard kini memakai pemasukan dari `payments` (bukan estimasi). Mode demo tetap data contoh.
- Teruji di browser dengan akun admin sementara (dihapus): tagihan 950rb → bayar 500rb → sisa 450rb; refund 50rb → sisa 500rb, pemasukan bersih 450rb; biaya BBM 320rb → laba 130rb (margin 29%); tanpa overflow di 390px. Advisor keamanan: hanya peringatan RPC publik yang disengaja + Leaked password protection. Belum ada: ekspor, filter periode di laporan, struk/kuitansi, pembayaran parsial terhubung ke status booking.

## DL-95 · Konfirmasi Owner untuk DL-94
- Owner menyetujui keempat keputusan di DL-94: tanpa jenis Deposit, tanpa kolom verifikasi, biaya perawatan diambil dari modul Perawatan (tidak dobel), dan "Belum lunas" mulai status Siap Serah-Terima.
