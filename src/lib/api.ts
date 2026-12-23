import type { InquiryValues } from "./validation";

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;
export const backendConfigured = Boolean(URL_ && KEY);
/**
 * Alur sewa v2 (inquiry → form detail → review) sementara berjalan di penyimpanan LOKAL browser (prototipe),
 * walau Supabase terpasang untuk unit/pengaturan. Set VITE_RENTAL_FLOW=db hanya setelah Fase 8 (integrasi) selesai.
 */
export const flowDb = backendConfigured && import.meta.env.VITE_RENTAL_FLOW === "db";

export type InquiryErrorCode = "invalid" | "rate_limited" | "network";
export class InquiryError extends Error {
  constructor(public code: InquiryErrorCode, message: string) { super(message); }
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const utm = (): Record<string, string> => {
  const p = new URLSearchParams(location.search); const o: Record<string, string> = {};
  for (const k of ["utm_source", "utm_medium", "utm_campaign"]) { const v = p.get(k); if (v) o[k] = v.slice(0, 80); }
  if (document.referrer) { try { o.referrer = new URL(document.referrer).hostname.slice(0, 80); } catch { /* abaikan */ } }
  return o;
};

/** Mengirim inquiry ke Supabase (RPC submit_inquiry). Tanpa env → mode demo (tidak ada data terkirim). */
export async function submitInquiry(v: InquiryValues, vehicleLabel: string, honeypot: string, vehicleId = ""): Promise<{ code: string; demo: boolean }> {
  if (!flowDb) {
    await new Promise((r) => setTimeout(r, 600));
    // Demo: simpan ke penyimpanan lokal prototipe agar alur form detail bisa dicoba.
    const { createInquiry } = await import("../admin/rentalStore");
    const { catalog } = await import("./catalog");
    const car = catalog.vehicles.find((x) => x.id === vehicleId);
    const saved = createInquiry({ name: v.name, whatsapp: v.phone, vehicleId, requestedVehicle: vehicleLabel, service: v.service === "self-drive" ? "self_drive" : "with_driver", startDate: v.startDate, startTime: v.startTime || "09:00", endDate: v.endDate, dailyRate: car?.pricePerDay ?? 0, driverRate: car?.driverPerDay ?? 0, notes: v.notes });
    return { code: saved?.code ?? "DEMO", demo: true };
  }
  let res: Response;
  try {
    res = await fetch(`${URL_}/rest/v1/rpc/submit_inquiry`, {
      method: "POST",
      headers: { "Content-Type": "application/json", apikey: KEY!, Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({
        p_name: v.name, p_whatsapp: v.phone, p_vehicle: vehicleLabel, p_start: v.startDate, p_end: v.endDate,
        p_service: v.service === "self-drive" ? "self_drive" : "with_driver", p_notes: v.notes, p_start_time: v.startTime || null, p_website: honeypot, p_source: utm(),
        ...(UUID.test(vehicleId) ? { p_vehicle_id: vehicleId } : {}),
      }),
    });
  } catch { throw new InquiryError("network", "Koneksi bermasalah. Coba lagi."); }
  if (res.ok) return { code: (await res.json()) as string, demo: false };
  const body = await res.json().catch(() => ({}));
  const msg = String(body?.message ?? "");
  if (msg.includes("rate_limited")) throw new InquiryError("rate_limited", "Terlalu banyak permintaan dari nomor ini. Coba lagi nanti.");
  if (msg.startsWith("invalid_")) throw new InquiryError("invalid", "Data tidak valid. Periksa kembali isianmu.");
  throw new InquiryError("network", "Permintaan gagal dikirim. Coba lagi.");
}

/** start/end = tanggal WIB (inklusif, kompatibel lama); startAt/endAt = "YYYY-MM-DDTHH:mm" WIB, endAt sudah termasuk jeda 2 jam. */
export interface DateRange { start: string; end: string; startAt?: string; endAt?: string }
const rangeCache = new Map<string, Promise<DateRange[]>>();

/** Rentang tanggal terisi suatu unit (publik, tanpa data pelanggan). Gagal/tanpa backend → kosong (tidak memblokir form). */
export function getUnavailableRanges(vehicleId: string): Promise<DateRange[]> {
  if (!backendConfigured || !UUID.test(vehicleId)) return Promise.resolve([]);
  let p = rangeCache.get(vehicleId);
  if (!p) {
    p = fetch(`${URL_}/rest/v1/rpc/get_unavailable_ranges`, {
      method: "POST", headers: { "Content-Type": "application/json", apikey: KEY!, Authorization: `Bearer ${KEY}` },
      body: JSON.stringify({ p_vehicle: vehicleId }), signal: AbortSignal.timeout(4000),
    }).then((r) => (r.ok ? r.json() : [])).then((j) => (Array.isArray(j) ? (j as DateRange[]) : [])).catch(() => []);
    rangeCache.set(vehicleId, p);
    setTimeout(() => rangeCache.delete(vehicleId), 60_000); // segarkan tiap menit
  }
  return p;
}

/**
 * Apakah jadwal yang diminta beririsan dengan rentang terisi (sudah termasuk jeda 2 jam)?
 * Dengan jam mulai: bandingkan menurut jam (jam selesai = jam mulai di hari selesai). Tanpa jam: perkiraan per hari (inklusif).
 */
export function overlapsRanges(ranges: DateRange[], startDate: string, endDate: string, startTime = ""): boolean {
  if (!startDate || !endDate || endDate < startDate) return false;
  const s = `${startDate}T${startTime || "00:00"}`; const e = startTime ? `${endDate}T${startTime}` : `${endDate}T23:59`;
  return ranges.some((r) => (r.startAt && r.endAt ? r.startAt < e && s < r.endAt : r.start <= endDate && startDate <= r.end));
}
