/**
 * Aturan inti alur sewa v2 (lihat docs/product/RENTAL_FLOW_V2.md).
 * Fungsi murni tanpa efek samping: aman diuji, dan dipakai ulang saat database dipasang.
 * Semua waktu = waktu lokal Indonesia (WIB, UTC+7) dengan format "YYYY-MM-DDTHH:mm".
 */

export const RENTAL_STATUSES = [
  "new_inquiry", "under_review", "quoted", "waiting_payment", "confirmed", "docs_review",
  "ready_for_handover", "active", "overdue", "returned", "completed", "cancelled",
] as const;
export type RentalStatus = (typeof RENTAL_STATUSES)[number];

export const STATUS_LABEL: Record<RentalStatus, string> = {
  new_inquiry: "New Inquiry", under_review: "Under Review", quoted: "Quoted", waiting_payment: "Hold (unit ditahan)",
  confirmed: "Confirmed", docs_review: "Review Dokumen", ready_for_handover: "Siap Serah-Terima", active: "Aktif",
  overdue: "Terlambat", returned: "Dikembalikan", completed: "Selesai", cancelled: "Dibatalkan",
};

/** Jalur normal (untuk stepper). */
export const MAIN_FLOW: RentalStatus[] = ["new_inquiry", "under_review", "quoted", "waiting_payment", "confirmed", "docs_review", "ready_for_handover", "active", "returned", "completed"];

/** Status yang MEMBLOKIR jadwal unit (inquiry/quoted tidak memblokir). */
export const BLOCKING: RentalStatus[] = ["waiting_payment", "confirmed", "docs_review", "ready_for_handover", "active", "overdue"];

export const TRANSITIONS: Record<RentalStatus, RentalStatus[]> = {
  new_inquiry: ["under_review", "quoted", "waiting_payment", "cancelled"],
  under_review: ["quoted", "waiting_payment", "cancelled"],
  quoted: ["waiting_payment", "confirmed", "cancelled"],
  waiting_payment: ["confirmed", "quoted", "cancelled"],
  confirmed: ["docs_review", "cancelled"],
  docs_review: ["ready_for_handover", "cancelled"],
  ready_for_handover: ["active", "cancelled"],
  active: ["returned", "overdue"],
  overdue: ["returned"],
  returned: ["completed"],
  completed: [],
  cancelled: [],
};

/** Tiga tab daftar: Inquiry (belum disetujui), Booking (sudah disetujui, berjalan), Selesai (selesai/batal). */
export type ListTab = "inquiry" | "booking" | "selesai";
export function tabOf(s: RentalStatus): ListTab {
  if (s === "new_inquiry" || s === "under_review" || s === "quoted" || s === "waiting_payment") return "inquiry";
  if (s === "completed" || s === "cancelled") return "selesai";
  return "booking";
}

/* ---------- waktu ---------- */
const MIN = 60_000;
export const toMs = (local: string): number => Date.parse(`${local}:00+07:00`);
export const isLocalDateTime = (s: string): boolean => /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(s) && Number.isFinite(toMs(s));
export function fromMs(ms: number): string {
  const d = new Date(ms + 7 * 60 * MIN);
  return d.toISOString().slice(0, 16);
}
export const addMinutes = (local: string, m: number): string => fromMs(toMs(local) + m * MIN);

/** Sewa dihitung per blok 24 jam sejak jam mulai (minimal 1 blok). */
export function billedDays(startAt: string, endAt: string): number {
  if (!isLocalDateTime(startAt) || !isLocalDateTime(endAt)) return 0;
  const minutes = (toMs(endAt) - toMs(startAt)) / MIN;
  return minutes > 0 ? Math.max(1, Math.ceil(minutes / 1440)) : 0;
}
/** Sewa lebih dari 3 hari (72 jam) wajib jaminan motor. */
export const needsCollateral = (startAt: string, endAt: string): boolean => billedDays(startAt, endAt) > 3;

/** Pilihan jam per 30 menit untuk form. */
export const TIME_SLOTS: string[] = Array.from({ length: 48 }, (_, i) => `${String(Math.floor(i / 2)).padStart(2, "0")}:${i % 2 ? "30" : "00"}`);

/* ---------- ongkos antar ---------- */
export interface DeliveryTier { upToKm: number; fee: number }
export const DEFAULT_DELIVERY_TIERS: DeliveryTier[] = [{ upToKm: 5, fee: 0 }, { upToKm: 10, fee: 50000 }, { upToKm: 20, fee: 100000 }];
export type DeliveryQuote = { ok: true; fee: number } | { ok: false; reason: "invalid" | "too_far" };
/** ≤5 km gratis; >5–10 km Rp50.000; >10–20 km Rp100.000; >20 km ditolak (hitung manual). */
export function deliveryQuote(km: number | null, tiers: DeliveryTier[] = DEFAULT_DELIVERY_TIERS): DeliveryQuote {
  if (km === null || !Number.isFinite(km) || km < 0) return { ok: false, reason: "invalid" };
  const t = tiers.find((x) => km <= x.upToKm);
  return t ? { ok: true, fee: t.fee } : { ok: false, reason: "too_far" };
}

/* ---------- denda ---------- */
export const LATE_TOLERANCE_MIN = 30;
export const LATE_HOURLY_RATE = 0.1;
export const LATE_FULL_DAY_HOURS = 6;
/**
 * Toleransi 30 menit. Setelahnya 10% tarif harian per jam berjalan (dibulatkan ke atas);
 * telat ≥ 6 jam = 1 hari penuh; berikutnya per blok 24 jam dengan aturan sama.
 */
export function lateFee(endAt: string, returnedAt: string, dailyRate: number): number {
  const late = Math.floor((toMs(returnedAt) - toMs(endAt)) / MIN);
  if (!Number.isFinite(late) || late <= LATE_TOLERANCE_MIN) return 0;
  const days = Math.floor(late / 1440);
  const rem = late - days * 1440;
  const remFee = rem <= LATE_TOLERANCE_MIN ? 0 : rem >= LATE_FULL_DAY_HOURS * 60 ? dailyRate : Math.ceil(rem / 60) * LATE_HOURLY_RATE * dailyRate;
  return Math.round(days * dailyRate + remFee);
}

/* ---------- kode ---------- */
export function nextCode(prefix: string, existing: string[], pad = 4): string {
  const re = new RegExp(`^${prefix}-(\\d+)$`);
  const max = existing.reduce((m, c) => { const x = re.exec(c); return x ? Math.max(m, Number(x[1])) : m; }, 0);
  return `${prefix}-${String(max + 1).padStart(pad, "0")}`;
}

/* ---------- jadwal bentrok (dengan jeda antar-sewa) ---------- */
export const DEFAULT_BUFFER_MIN = 120;
export function overlaps(a: { startAt: string; endAt: string }, b: { startAt: string; endAt: string }, bufferMin = DEFAULT_BUFFER_MIN): boolean {
  return toMs(a.startAt) < toMs(b.endAt) + bufferMin * MIN && toMs(b.startAt) < toMs(a.endAt) + bufferMin * MIN;
}

/* ---------- guard transisi ---------- */
export interface RentalLike {
  id: string; vehicleId: string; startAt: string; endAt: string; status: RentalStatus; address: string;
  deliveryLocked: boolean; docsApproved: boolean; collateralRecorded: boolean; handoverVerified?: boolean; agreementSigned?: boolean; collateralPending?: boolean;
}
export function canTransition(r: RentalLike, next: RentalStatus, all: RentalLike[], returnedAt?: string): { ok: true } | { ok: false; reason: string } {
  if (!TRANSITIONS[r.status].includes(next)) return { ok: false, reason: "Perpindahan status ini tidak diizinkan." };
  if (BLOCKING.includes(next) && !BLOCKING.includes(r.status)) {
    if (!r.vehicleId) return { ok: false, reason: "Pilih unit dulu." };
    const clash = all.find((o) => o.id !== r.id && o.vehicleId === r.vehicleId && BLOCKING.includes(o.status) && overlaps(r, o));
    if (clash) return { ok: false, reason: `Unit bentrok dengan booking lain (${clash.startAt.replace("T", " ")} – ${clash.endAt.replace("T", " ")}, termasuk jeda ${DEFAULT_BUFFER_MIN / 60} jam).` };
  }
  if (next === "ready_for_handover" || next === "active") {
    if (!r.docsApproved) return { ok: false, reason: "Dokumen customer belum disetujui." };
    if (r.address && !r.deliveryLocked) return { ok: false, reason: "Jarak dan ongkos antar belum dikunci admin." };
    if (needsCollateral(r.startAt, r.endAt) && !r.collateralRecorded) return { ok: false, reason: "Sewa lebih dari 3 hari: jaminan motor belum dicatat." };
  }
  if (next === "active" && !r.handoverVerified) return { ok: false, reason: "Verifikasi serah-terima (wajah cocok KTP, dokumen asli) belum dicentang." };
  if (next === "completed" && r.collateralPending) return { ok: false, reason: "Jaminan motor belum dikembalikan ke customer." };
  if (next === "active" && !r.agreementSigned) return { ok: false, reason: "Surat pernyataan belum ditandatangani customer." };
  if (next === "returned") {
    if (!returnedAt || !isLocalDateTime(returnedAt)) return { ok: false, reason: "Isi waktu unit kembali." };
  }
  return { ok: true };
}

/* ---------- pengembalian (Fase 7) ---------- */
/** Eskalasi ke Owner bila admin belum bertindak 60 menit setelah peringatan admin. */
export const OWNER_ESCALATION_MIN = 60;
export type ReturnAlert = "none" | "admin" | "owner";
/** Peringatan unit belum diproses kembali. "admin" = lewat jam selesai + toleransi; "owner" = 60 menit setelahnya tanpa tindakan admin. */
export function returnAlert(r: { status: string; endAt: string; lateConfirmed?: boolean }, nowLocal: string): ReturnAlert {
  if ((r.status !== "active" && r.status !== "overdue") || r.lateConfirmed) return "none";
  const over = (toMs(nowLocal) - toMs(r.endAt)) / MIN;
  if (over >= LATE_TOLERANCE_MIN + OWNER_ESCALATION_MIN) return "owner";
  return over >= LATE_TOLERANCE_MIN ? "admin" : "none";
}
/** Waktu kembali yang diinput harus masuk akal: tidak sebelum sewa dimulai dan tidak di masa depan (toleransi 5 menit). */
export function returnTimeError(startedAt: string | undefined, returnedAt: string, nowLocal: string): string | null {
  if (!isLocalDateTime(returnedAt)) return "Isi waktu unit kembali.";
  if (startedAt && toMs(returnedAt) < toMs(startedAt)) return "Waktu kembali tidak boleh sebelum sewa dimulai.";
  if (toMs(returnedAt) > toMs(nowLocal) + 5 * MIN) return "Waktu kembali tidak boleh di masa depan.";
  return null;
}
