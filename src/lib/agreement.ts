import { DEFAULT_DELIVERY_TIERS, LATE_FULL_DAY_HOURS, LATE_HOURLY_RATE, LATE_TOLERANCE_MIN, billedDays, needsCollateral } from "./rental";
import { formatRupiah } from "./format";

/**
 * Teks surat pernyataan & syarat dan ketentuan sewa.
 * STATUS: DRAF untuk prototipe — BELUM direview pihak hukum. Jangan dipakai untuk sewa sungguhan
 * sebelum direview dan sebelum Owner menetapkan butir bertanda "keputusan Owner" di docs/product/RENTAL_FLOW_V2.md.
 */
export const AGREEMENT_VERSION = "draf-0.2";

export interface Section { title: string; paragraphs: string[] }
export interface AgreementInput {
  code: string; customerName: string; customerCode: string; whatsapp: string; unitName: string; service: "self_drive" | "with_driver";
  startAt: string; endAt: string; dailyRate: number; driverRate: number; address: string; distanceKm: number | null; deliveryFee: number | null;
}

const pct = Math.round(LATE_HOURLY_RATE * 100);

/** Syarat dan ketentuan umum (tanpa data pribadi) — tampil di form customer. */
export function termsSections(): Section[] {
  const t = DEFAULT_DELIVERY_TIERS;
  return [
    { title: "Masa sewa dan keterlambatan", paragraphs: [
      "Sewa dihitung per blok 24 jam sejak jam mulai. Unit dikembalikan pada jam yang sama dengan jam mulai di hari terakhir.",
      `Keterlambatan sampai ${LATE_TOLERANCE_MIN} menit tidak dikenai denda. Setelah itu dikenai denda ${pct}% dari tarif harian untuk setiap jam keterlambatan (dibulatkan ke atas). Keterlambatan ${LATE_FULL_DAY_HOURS} jam atau lebih dihitung tambah 1 hari sewa penuh.`,
      "Perpanjangan harus diajukan sebelum waktu sewa habis dan disetujui admin sesuai ketersediaan unit. Selama belum disetujui, keterlambatan tetap dihitung.",
      "Jika unit belum kembali dan penyewa tidak dapat dihubungi, Perkasa Rent berhak menghubungi kontak yang tertera dan menempuh langkah yang wajar untuk menarik kembali unit.",
    ] },
    { title: "Pembayaran", paragraphs: ["Pembayaran dilakukan saat serah-terima unit, meliputi biaya sewa, ongkos antar, dan biaya lain yang telah disepakati. Denda dan biaya tambahan dibayar saat unit dikembalikan."] },
    { title: "Pengantaran dan penjemputan", paragraphs: [
      `Unit diantar dan dijemput kembali di alamat penyewa. Ongkos antar: sampai ${t[0].upToKm} km gratis; di atas ${t[0].upToKm}–${t[1].upToKm} km ${formatRupiah(t[1].fee)}; di atas ${t[1].upToKm}–${t[2].upToKm} km ${formatRupiah(t[2].fee)}; di atas ${t[2].upToKm} km dihitung manual oleh admin.`,
      "Jarak dan ongkos final dikonfirmasi admin sebelum unit diantar.",
    ] },
    { title: "Kondisi unit, kerusakan, dan kehilangan", paragraphs: [
      "Penyewa wajib menjaga unit dan mengembalikannya dalam kondisi seperti saat diterima, sesuai catatan dan foto serah-terima.",
      "Kerusakan, lecet, atau kehilangan yang terjadi selama masa sewa karena penggunaan penyewa menjadi tanggung jawab penyewa. Penyewa wajib segera melapor kepada admin, dan kepada pihak berwajib bila terjadi kecelakaan atau kehilangan.",
    ] },
    { title: "Jaminan untuk sewa lebih dari 3 hari", paragraphs: ["Sewa lebih dari 3 hari wajib menyerahkan jaminan berupa 1 unit sepeda motor. Jaminan dicatat saat serah-terima dan dikembalikan setelah unit dikembalikan dan seluruh kewajiban penyewa diselesaikan."] },
    { title: "Larangan", paragraphs: [
      "Unit tidak boleh disewakan kembali, dipindahtangankan, atau dikemudikan orang lain tanpa izin (untuk layanan tanpa sopir), dan tidak boleh dipakai untuk kegiatan melanggar hukum atau balapan.",
      "Bahan bakar, tol, parkir, dan denda lalu lintas selama masa sewa menjadi tanggungan penyewa. Untuk layanan dengan sopir, tarif sopir tidak termasuk bahan bakar, tol, dan parkir.",
    ] },
    { title: "Pengakhiran sewa", paragraphs: [
      "Perkasa Rent berhak menolak serah-terima atau mengakhiri sewa dan menarik kembali unit bila dokumen tidak sesuai atau tidak asli, verifikasi gagal, atau penyewa melanggar ketentuan surat ini.",
    ] },
    { title: "Penyelesaian perselisihan", paragraphs: [
      "Perselisihan diselesaikan terlebih dahulu secara musyawarah. Surat ini tunduk pada hukum Republik Indonesia.",
    ] },
    { title: "Data pribadi", paragraphs: ["Data dan dokumen penyewa (KTP, KK, SIM, alamat, nomor WhatsApp) dipakai untuk verifikasi dan administrasi sewa, dan hanya diakses oleh tim yang berwenang."] },
  ];
}

/** Surat pernyataan lengkap untuk satu booking. */
export function agreementSections(i: AgreementInput): Section[] {
  const days = billedDays(i.startAt, i.endAt);
  const daily = i.dailyRate + (i.service === "with_driver" ? i.driverRate : 0);
  const rent = days * daily;
  const collateral = needsCollateral(i.startAt, i.endAt);
  const dt = (s: string) => s.replace("T", " pukul ");
  const summary: Section = { title: "Ringkasan sewa", paragraphs: [
    `Kode booking: ${i.code} · Kode penyewa: ${i.customerCode}`,
    `Penyewa: ${i.customerName} (WhatsApp ${i.whatsapp})`,
    `Unit: ${i.unitName} · Layanan: ${i.service === "with_driver" ? "dengan sopir" : "tanpa sopir (self-drive)"}`,
    `Mulai: ${dt(i.startAt)} · Selesai: ${dt(i.endAt)} (${days} hari)`,
    `Tarif: ${days} hari × ${formatRupiah(daily)} = ${formatRupiah(rent)}` + (i.deliveryFee ? ` + ongkos antar ${formatRupiah(i.deliveryFee)} (${i.distanceKm} km)` : i.deliveryFee === 0 ? ` + ongkos antar gratis (${i.distanceKm} km)` : ""),
    `Alamat antar dan jemput: ${i.address || "-"}`,
  ] };
  const terms = termsSections();
  const collateralSection = terms.find((s) => s.title.startsWith("Jaminan"))!;
  collateralSection.paragraphs = collateral ? [...collateralSection.paragraphs, "Untuk sewa ini jaminan WAJIB diserahkan, dan jenis serta nomor polisi motor jaminan dicatat pada saat serah-terima."] : ["Sewa ini tidak lebih dari 3 hari sehingga jaminan motor tidak diwajibkan."];
  return [
    summary,
    { title: "Pernyataan penyewa", paragraphs: [
      "Saya menyatakan bahwa dokumen identitas yang saya unggah dan tunjukkan (KTP, KK, SIM) adalah asli, milik saya, dan SIM saya masih berlaku.",
      "Saya bersedia diverifikasi wajah dan dokumen asli saya pada saat serah-terima, dan menerima unit dalam kondisi sesuai catatan serah-terima.",
    ] },
    ...terms,
    { title: "Persetujuan", paragraphs: ["Dengan menandatangani surat ini, saya menyatakan telah membaca, memahami, dan menyetujui seluruh isi surat pernyataan dan syarat dan ketentuan di atas, termasuk ketentuan keterlambatan, denda, serta tanggung jawab atas kerusakan atau kehilangan."] },
  ];
}

export const agreementText = (i: AgreementInput): string => agreementSections(i).map((s) => `${s.title}\n${s.paragraphs.join("\n")}`).join("\n\n");

export async function sha256(text: string): Promise<string> {
  const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, "0")).join("");
}
