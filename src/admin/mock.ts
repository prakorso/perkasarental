/**
 * DATA CONTOH (mock) untuk demonstrasi UI. Seluruh nama, nomor, plat, dan angka
 * di file ini fiktif dan tidak berasal dari data produksi.
 * "Hari ini" dibekukan agar tampilan konsisten.
 */
export const TODAY = "2027-01-18";
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
export const addDays = (iso: string, n: number): string => {
  const d = new Date(iso + "T00:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10);
};
export const diffDays = (a: string, b: string): number => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);
export const fmtDate = (iso: string): string => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]} ${iso.slice(0, 4)}`;
export const fmtShort = (iso: string): string => `${+iso.slice(8)} ${MONTHS[+iso.slice(5, 7) - 1]}`;
export const fmtRp = (n: number): string => `Rp ${new Intl.NumberFormat("id-ID").format(Math.round(n))}`;
export const fmtNum = (n: number): string => new Intl.NumberFormat("id-ID").format(n);
export const fmtJt = (n: number): string => `Rp ${(n / 1e6).toFixed(1).replace(".", ",")} jt`;

/* ---------- Kendaraan ---------- */
export type VehicleStatus = "Available" | "Reserved" | "Rented" | "Maintenance" | "Inactive";
export interface Vehicle {
  id: string; name: string; brand: string; model: string; plate: string; year: number;
  transmission: "Manual" | "Automatic"; seats: number; ownership: "Milik Sendiri" | "Titipan Mitra" | "Leasing";
  price: number; driverPrice: number; status: VehicleStatus; odometer: number;
  docs: { name: string; expiry: string }[];
}
const docs = (stnk: string, pajak: string, asuransi: string) => [
  { name: "STNK", expiry: stnk }, { name: "Pajak Tahunan", expiry: pajak }, { name: "Asuransi", expiry: asuransi },
];
export const vehicles: Vehicle[] = [
  { id: "v1", name: "Toyota Avanza #1", brand: "Toyota", model: "Avanza 1.3 G", plate: "B 1234 XYZ", year: 2022, transmission: "Manual", seats: 7, ownership: "Milik Sendiri", price: 450000, driverPrice: 300000, status: "Rented", odometer: 48210, docs: docs("2027-08-12", "2027-08-12", "2027-11-01") },
  { id: "v2", name: "Toyota Avanza #2", brand: "Toyota", model: "Avanza 1.3 E", plate: "B 2345 ABC", year: 2021, transmission: "Manual", seats: 7, ownership: "Milik Sendiri", price: 450000, driverPrice: 300000, status: "Rented", odometer: 71940, docs: docs("2027-03-02", "2027-03-02", "2027-02-10") },
  { id: "v3", name: "Toyota Innova Reborn", brand: "Toyota", model: "Innova Reborn 2.4 G", plate: "B 3456 DEF", year: 2023, transmission: "Automatic", seats: 7, ownership: "Milik Sendiri", price: 750000, driverPrice: 350000, status: "Reserved", odometer: 29870, docs: docs("2028-05-20", "2027-05-20", "2027-09-15") },
  { id: "v4", name: "Toyota Innova Zenix", brand: "Toyota", model: "Innova Zenix 2.0 G", plate: "B 4567 GHI", year: 2023, transmission: "Automatic", seats: 7, ownership: "Leasing", price: 850000, driverPrice: 350000, status: "Rented", odometer: 33120, docs: docs("2028-02-14", "2027-02-14", "2027-12-01") },
  { id: "v5", name: "Mitsubishi Xpander #1", brand: "Mitsubishi", model: "Xpander Ultimate", plate: "B 5678 JKL", year: 2022, transmission: "Automatic", seats: 7, ownership: "Titipan Mitra", price: 650000, driverPrice: 300000, status: "Available", odometer: 40560, docs: docs("2027-10-03", "2027-10-03", "2027-10-03") },
  { id: "v6", name: "Mitsubishi Xpander #2", brand: "Mitsubishi", model: "Xpander GLS", plate: "B 6789 MNO", year: 2021, transmission: "Manual", seats: 7, ownership: "Milik Sendiri", price: 600000, driverPrice: 300000, status: "Maintenance", odometer: 66310, docs: docs("2027-06-18", "2027-06-18", "2027-01-30") },
  { id: "v7", name: "Toyota Hiace Commuter", brand: "Toyota", model: "Hiace Commuter", plate: "B 7890 PQR", year: 2022, transmission: "Manual", seats: 15, ownership: "Milik Sendiri", price: 1200000, driverPrice: 400000, status: "Available", odometer: 52780, docs: docs("2027-09-09", "2027-09-09", "2027-09-09") },
  { id: "v8", name: "Honda Brio", brand: "Honda", model: "Brio Satya E", plate: "B 8901 STU", year: 2020, transmission: "Manual", seats: 5, ownership: "Titipan Mitra", price: 350000, driverPrice: 250000, status: "Inactive", odometer: 88400, docs: docs("2027-02-25", "2027-02-25", "2026-12-20") },
];
export const vehicleById = (id: string): Vehicle | undefined => vehicles.find((v) => v.id === id);

/* ---------- Pelanggan ---------- */
export interface Customer { id: string; name: string; wa: string; email: string; status: "Baru" | "Aktif" | "VIP" | "Perlu Perhatian"; notes: string; joined: string }
export const customers: Customer[] = [
  { id: "c1", name: "Budi Santoso", wa: "0812 0000 0001", email: "budi@example.com", status: "VIP", notes: "Pelanggan rutin, selalu tepat waktu.", joined: "2026-06-12" },
  { id: "c2", name: "Siti Rahmawati", wa: "0812 0000 0002", email: "siti@example.com", status: "Aktif", notes: "", joined: "2026-09-03" },
  { id: "c3", name: "Andi Wijaya", wa: "0812 0000 0003", email: "", status: "Aktif", notes: "Minta unit bersih sebelum serah terima.", joined: "2026-10-21" },
  { id: "c4", name: "Dewi Lestari", wa: "0812 0000 0004", email: "dewi@example.com", status: "Baru", notes: "", joined: "2027-01-14" },
  { id: "c5", name: "Rudi Hartono", wa: "0812 0000 0005", email: "", status: "Baru", notes: "", joined: "2027-01-17" },
  { id: "c6", name: "Maya Putri", wa: "0812 0000 0006", email: "maya@example.com", status: "Perlu Perhatian", notes: "Pengembalian terlambat 1 hari (sedang berjalan).", joined: "2026-11-30" },
  { id: "c7", name: "Fajar Nugroho", wa: "0812 0000 0007", email: "", status: "Baru", notes: "", joined: "2027-01-18" },
  { id: "c8", name: "Lina Marlina", wa: "0812 0000 0008", email: "lina@example.com", status: "Baru", notes: "", joined: "2027-01-18" },
];
export const customerById = (id: string): Customer | undefined => customers.find((c) => c.id === id);

/* ---------- Booking ---------- */
export const BOOKING_STATUSES = ["New Inquiry", "Under Review", "Quoted", "Waiting Payment", "Confirmed", "Active", "Completed", "Cancelled", "Overdue"] as const;
export type BookingStatus = (typeof BOOKING_STATUSES)[number];
export type PaymentStatus = "Belum Bayar" | "DP" | "Lunas" | "Dikembalikan";
export interface Booking {
  id: string; customerId: string; vehicleId: string; start: string; end: string; driver: boolean;
  value: number; payment: PaymentStatus; status: BookingStatus; source: string; notes: string; created: string;
}
export const INQUIRY_STATUSES: BookingStatus[] = ["New Inquiry", "Under Review", "Quoted"];
export const bookings: Booking[] = [
  { id: "BK-2701", customerId: "c1", vehicleId: "v1", start: "2027-01-15", end: "2027-01-19", driver: false, value: 1800000, payment: "Lunas", status: "Active", source: "Organic Search", notes: "Serah terima di kantor.", created: "2027-01-10" },
  { id: "BK-2702", customerId: "c2", vehicleId: "v3", start: "2027-01-20", end: "2027-01-23", driver: true, value: 4200000, payment: "DP", status: "Confirmed", source: "Direct", notes: "Antar ke bandara, jemput 06.00.", created: "2027-01-12" },
  { id: "BK-2703", customerId: "c3", vehicleId: "v4", start: "2027-01-17", end: "2027-01-20", driver: false, value: 2550000, payment: "Lunas", status: "Active", source: "Paid Ads", notes: "", created: "2027-01-14" },
  { id: "BK-2704", customerId: "c4", vehicleId: "v5", start: "2027-01-22", end: "2027-01-25", driver: false, value: 1950000, payment: "Belum Bayar", status: "Waiting Payment", source: "Social Media", notes: "Hold berlaku sampai 19 Jan 18.00.", created: "2027-01-16" },
  { id: "BK-2705", customerId: "c5", vehicleId: "v7", start: "2027-01-25", end: "2027-01-27", driver: true, value: 3600000, payment: "Belum Bayar", status: "Quoted", source: "Referral", notes: "Rombongan keluarga, 12 orang.", created: "2027-01-17" },
  { id: "BK-2706", customerId: "c6", vehicleId: "v2", start: "2027-01-15", end: "2027-01-17", driver: false, value: 900000, payment: "DP", status: "Overdue", source: "Direct", notes: "Pelanggan dihubungi 18 Jan pagi, belum ada kabar.", created: "2027-01-09" },
  { id: "BK-2707", customerId: "c7", vehicleId: "v5", start: "2027-01-28", end: "2027-01-30", driver: false, value: 1300000, payment: "Belum Bayar", status: "Under Review", source: "Organic Search", notes: "Cek bentrok dengan hold BK-2704.", created: "2027-01-18" },
  { id: "BK-2708", customerId: "c8", vehicleId: "v3", start: "2027-01-30", end: "2027-02-02", driver: true, value: 4200000, payment: "Belum Bayar", status: "New Inquiry", source: "Organic Search", notes: "", created: "2027-01-18" },
  { id: "BK-2709", customerId: "c1", vehicleId: "v2", start: "2027-01-08", end: "2027-01-10", driver: false, value: 900000, payment: "Lunas", status: "Completed", source: "Direct", notes: "", created: "2027-01-04" },
  { id: "BK-2710", customerId: "c2", vehicleId: "v6", start: "2027-01-12", end: "2027-01-14", driver: false, value: 1200000, payment: "Dikembalikan", status: "Cancelled", source: "Paid Ads", notes: "Dibatalkan pelanggan, DP dikembalikan.", created: "2027-01-07" },
];
export const bookingById = (id: string): Booking | undefined => bookings.find((b) => b.id === id);
export const nights = (b: Booking): number => diffDays(b.start, b.end) + 1;

/* ---------- Perawatan ---------- */
export type MaintStatus = "Terjadwal" | "Berlangsung" | "Selesai" | "Terlambat";
export interface Maintenance { id: string; vehicleId: string; type: string; start: string; end: string; vendor: string; cost: number; status: MaintStatus; nextDate: string; nextKm: number; notes: string }
export const maintenance: Maintenance[] = [
  { id: "MT-031", vehicleId: "v6", type: "Perbaikan AC", start: "2027-01-17", end: "2027-01-21", vendor: "Bengkel Contoh Jaya", cost: 1500000, status: "Berlangsung", nextDate: "2027-07-21", nextKm: 72000, notes: "Kompresor diganti." },
  { id: "MT-032", vehicleId: "v1", type: "Servis Berkala 50.000 km", start: "2027-01-28", end: "2027-01-28", vendor: "Bengkel Contoh Jaya", cost: 1100000, status: "Terjadwal", nextDate: "2027-07-28", nextKm: 58000, notes: "" },
  { id: "MT-033", vehicleId: "v3", type: "Ganti Oli & Filter", start: "2027-01-25", end: "2027-01-25", vendor: "Bengkel Resmi Contoh", cost: 650000, status: "Terjadwal", nextDate: "2027-07-25", nextKm: 35000, notes: "" },
  { id: "MT-030", vehicleId: "v7", type: "Servis Berkala 50.000 km", start: "2027-01-05", end: "2027-01-06", vendor: "Bengkel Resmi Contoh", cost: 2300000, status: "Selesai", nextDate: "2027-07-05", nextKm: 60000, notes: "" },
  { id: "MT-029", vehicleId: "v4", type: "Ganti Ban (4)", start: "2027-01-02", end: "2027-01-02", vendor: "Toko Ban Contoh", cost: 4200000, status: "Selesai", nextDate: "2028-01-02", nextKm: 70000, notes: "" },
  { id: "MT-027", vehicleId: "v8", type: "Servis Berkala 90.000 km", start: "2026-12-28", end: "2026-12-28", vendor: "-", cost: 0, status: "Terlambat", nextDate: "2026-12-28", nextKm: 90000, notes: "Unit nonaktif, servis ditunda." },
];

/* ---------- Keuangan ---------- */
export interface Tx { id: string; date: string; bookingId: string; type: "Pembayaran Sewa" | "Deposit" | "Refund" | "Biaya Tambahan"; method: string; amount: number; verified: "Terverifikasi" | "Menunggu Verifikasi" }
export const transactions: Tx[] = [
  { id: "TX-9101", date: "2027-01-18", bookingId: "BK-2703", type: "Pembayaran Sewa", method: "Transfer BCA", amount: 2550000, verified: "Menunggu Verifikasi" },
  { id: "TX-9100", date: "2027-01-17", bookingId: "BK-2702", type: "Pembayaran Sewa", method: "Transfer BCA", amount: 2000000, verified: "Terverifikasi" },
  { id: "TX-9099", date: "2027-01-17", bookingId: "BK-2701", type: "Deposit", method: "Tunai", amount: 500000, verified: "Terverifikasi" },
  { id: "TX-9098", date: "2027-01-15", bookingId: "BK-2701", type: "Pembayaran Sewa", method: "QRIS", amount: 1800000, verified: "Terverifikasi" },
  { id: "TX-9097", date: "2027-01-15", bookingId: "BK-2706", type: "Pembayaran Sewa", method: "Transfer BCA", amount: 450000, verified: "Terverifikasi" },
  { id: "TX-9096", date: "2027-01-13", bookingId: "BK-2710", type: "Refund", method: "Transfer BCA", amount: -600000, verified: "Terverifikasi" },
  { id: "TX-9095", date: "2027-01-10", bookingId: "BK-2709", type: "Biaya Tambahan", method: "Tunai", amount: 150000, verified: "Terverifikasi" },
  { id: "TX-9094", date: "2027-01-10", bookingId: "BK-2709", type: "Pembayaran Sewa", method: "QRIS", amount: 900000, verified: "Terverifikasi" },
  { id: "TX-9093", date: "2027-01-08", bookingId: "BK-2709", type: "Deposit", method: "Tunai", amount: 500000, verified: "Terverifikasi" },
];
export interface Expense { id: string; date: string; category: string; amount: number; method: string; vehicleId: string; notes: string }
export const EXPENSE_CATEGORIES = ["Gaji Driver", "Perawatan", "BBM", "Cuci & Detailing", "Pajak & Asuransi", "Operasional Kantor", "Lainnya"];
export const expenses: Expense[] = [
  { id: "EX-501", date: "2027-01-17", category: "Perawatan", amount: 1500000, method: "Transfer BCA", vehicleId: "v6", notes: "Uang muka perbaikan AC" },
  { id: "EX-500", date: "2027-01-16", category: "Gaji Driver", amount: 1050000, method: "Tunai", vehicleId: "v3", notes: "Driver BK-2702 (3 hari)" },
  { id: "EX-499", date: "2027-01-14", category: "BBM", amount: 320000, method: "Tunai", vehicleId: "v4", notes: "" },
  { id: "EX-498", date: "2027-01-12", category: "Cuci & Detailing", amount: 180000, method: "Tunai", vehicleId: "v2", notes: "Setelah pengembalian BK-2709" },
  { id: "EX-497", date: "2027-01-10", category: "Pajak & Asuransi", amount: 2750000, method: "Transfer BCA", vehicleId: "v7", notes: "Perpanjangan asuransi" },
  { id: "EX-496", date: "2027-01-05", category: "Perawatan", amount: 2300000, method: "Transfer BCA", vehicleId: "v7", notes: "Servis berkala" },
  { id: "EX-495", date: "2027-01-03", category: "Operasional Kantor", amount: 850000, method: "Tunai", vehicleId: "", notes: "Listrik & internet" },
  { id: "EX-494", date: "2027-01-02", category: "Perawatan", amount: 4200000, method: "Transfer BCA", vehicleId: "v4", notes: "Ganti ban" },
];
export const monthly = {
  labels: ["Agu", "Sep", "Okt", "Nov", "Des", "Jan"],
  revenue: [18.2e6, 21.5e6, 19.8e6, 24.6e6, 31.2e6, 27.4e6],
  expense: [9.1e6, 10.4e6, 9.8e6, 11.9e6, 14.7e6, 12.6e6],
};
export const expenseBreakdown = [
  { label: "Perawatan", value: 8000000 }, { label: "Gaji Driver", value: 1050000 }, { label: "Pajak & Asuransi", value: 2750000 },
  { label: "BBM", value: 320000 }, { label: "Lainnya", value: 1030000 },
];

/* ---------- Marketing ---------- */
const wave = (n: number, base: number, amp: number, trend: number, seed: number) =>
  Array.from({ length: n }, (_, i) => Math.round(base + trend * i + amp * Math.sin(i * 0.9 + seed) + amp * 0.4 * Math.sin(i * 2.3 + seed * 2)));
export const trafficSeries = { labels: Array.from({ length: 31 }, (_, i) => `${i + 1} Jan`), traffic: wave(31, 330, 70, 4, 1), leads: wave(31, 9, 3, 0.2, 2) };
export const sources = [
  { label: "Organic Search", value: 42, color: "#c8101e" }, { label: "Paid Ads", value: 28, color: "#ee8d93" },
  { label: "Direct", value: 15, color: "#17191c" }, { label: "Social Media", value: 9, color: "#8a8c90" }, { label: "Referral", value: 6, color: "#cfd0d3" },
];
export const sitePages = [
  { title: "Beranda", url: "/", traffic: 5210, leads: 158, status: "Terbit" },
  { title: "Unit — Toyota Avanza", url: "/unit/toyota-avanza", traffic: 2480, leads: 98, status: "Terbit" },
  { title: "Unit — Toyota Innova", url: "/unit/toyota-innova", traffic: 1930, leads: 71, status: "Terbit" },
  { title: "Cara Sewa", url: "/cara-sewa", traffic: 1620, leads: 38, status: "Terbit" },
  { title: "Tips Sewa Mobil", url: "/blog/tips-sewa-mobil", traffic: 1215, leads: 29, status: "Terbit" },
  { title: "Promo Akhir Tahun", url: "/promo", traffic: 0, leads: 0, status: "Draft" },
];
export const campaigns = [
  { name: "Google Ads — Sewa Mobil Jakarta", source: "Paid Ads", traffic: 4010, leads: 96, bookings: 21, spend: 4800000 },
  { name: "Instagram — Promo Liburan", source: "Social Media", traffic: 1290, leads: 34, bookings: 6, spend: 1500000 },
  { name: "Kampanye Referral Pelanggan", source: "Referral", traffic: 860, leads: 41, bookings: 14, spend: 0 },
  { name: "WhatsApp Broadcast Pelanggan Lama", source: "Direct", traffic: 540, leads: 28, bookings: 12, spend: 0 },
];
export const seo = {
  organic: 6018, organicDelta: 47, keywords: 128, keywordsDelta: 24, position: 8.4, positionDelta: 2.1,
  clicks: 2340, impressions: 61200, series: wave(31, 130, 25, 3, 4),
};
export type ArticleStatus = "Terbit" | "Draft";
export interface Article { id: string; title: string; slug: string; metaTitle: string; metaDesc: string; content: string; status: ArticleStatus; date: string; thumb: string }
export const articles: Article[] = [
  { id: "a1", title: "Tips Memilih Mobil Rental untuk Liburan Keluarga", slug: "tips-memilih-mobil-rental-liburan-keluarga", metaTitle: "Tips Memilih Mobil Rental untuk Liburan Keluarga", metaDesc: "Panduan memilih kapasitas, transmisi, dan layanan sopir saat menyewa mobil untuk liburan bersama keluarga.", content: "## Kenali jumlah penumpang\nPilih unit sesuai jumlah penumpang dan bagasi.\n\n## Manual atau automatic?\n- Automatic lebih nyaman di kota\n- Manual biasanya lebih hemat\n\nHubungi **tim kami** untuk rekomendasi.", status: "Terbit", date: "2027-01-24", thumb: "" },
  { id: "a2", title: "Syarat dan Ketentuan Sewa Mobil Terbaru", slug: "syarat-ketentuan-sewa-mobil", metaTitle: "Syarat & Ketentuan Sewa Mobil", metaDesc: "Dokumen yang perlu disiapkan dan aturan pemakaian untuk sewa mobil lepas kunci maupun dengan sopir.", content: "## Dokumen\n- KTP\n- SIM A aktif\n\n## Aturan pemakaian\nUnit tidak boleh dipindahtangankan.", status: "Terbit", date: "2027-01-20", thumb: "" },
  { id: "a3", title: "Rekomendasi Mobil Rental untuk Perjalanan Luar Kota", slug: "rekomendasi-mobil-rental-luar-kota", metaTitle: "Rekomendasi Mobil Rental Luar Kota", metaDesc: "", content: "## Draft\nBelum selesai ditulis.", status: "Draft", date: "2027-01-18", thumb: "" },
  { id: "a4", title: "Sewa Mobil dengan Sopir vs Lepas Kunci", slug: "sewa-mobil-dengan-sopir-vs-lepas-kunci", metaTitle: "Sewa Mobil dengan Sopir vs Lepas Kunci", metaDesc: "Perbandingan biaya, kenyamanan, dan risiko dari dua pilihan layanan.", content: "## Perbandingan\nIsi artikel contoh.", status: "Terbit", date: "2027-01-09", thumb: "" },
];

/* ---------- Notifikasi dashboard ---------- */
export type NotifKind = "inquiry" | "return" | "overdue" | "maintenance" | "automation";
export const notifications: { kind: NotifKind; title: string; text: string; time: string; to: string }[] = [
  { kind: "inquiry", title: "2 inquiry baru dari website", text: "BK-2707 dan BK-2708 menunggu ditinjau.", time: "Hari ini", to: "/admin/booking" },
  { kind: "overdue", title: "Sewa terlambat: B 2345 ABC", text: "BK-2706 seharusnya kembali 17 Jan.", time: "1 hari lalu", to: "/admin/booking/BK-2706" },
  { kind: "return", title: "Pengembalian mendatang", text: "B 1234 XYZ hari ini · B 4567 GHI 20 Jan.", time: "Hari ini", to: "/admin/serah-terima" },
  { kind: "maintenance", title: "Perawatan mendatang", text: "B 3456 DEF ganti oli 25 Jan.", time: "7 hari lagi", to: "/admin/perawatan" },
  { kind: "automation", title: "Pengingat otomatis (contoh)", text: "Pengingat pembayaran terkirim ke BK-2704.", time: "Hari ini", to: "/admin/booking/BK-2704" },
];
