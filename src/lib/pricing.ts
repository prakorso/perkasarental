import type { ServiceCode, Vehicle } from "../types";

const DAY_MS = 24 * 60 * 60 * 1000;

export function enabledServices(v: Vehicle): ServiceCode[] {
  return (Object.keys(v.services) as ServiceCode[]).filter((s) => v.services[s].enabled);
}

/** Harga "mulai dari" = termurah di antara layanan yang aktif; null jika tidak ada layanan aktif. */
export function startingPrice(v: Vehicle): number | null {
  const prices = enabledServices(v).map((s) => v.services[s].pricePerDay);
  return prices.length ? Math.min(...prices) : null;
}

/** Jumlah hari sewa (minimal 1). Tanggal berformat YYYY-MM-DD; kembali sama dengan ambil dihitung 1 hari. */
export function rentalDays(pickup: string, ret: string): number | null {
  const a = Date.parse(pickup + "T00:00:00Z");
  const b = Date.parse(ret + "T00:00:00Z");
  if (Number.isNaN(a) || Number.isNaN(b) || b < a) return null;
  return Math.max(1, Math.round((b - a) / DAY_MS));
}

export interface Estimate {
  days: number;
  perDay: number;
  total: number;
}

/** Estimasi saja; harga final dikonfirmasi admin lewat WhatsApp. */
export function estimate(v: Vehicle, service: ServiceCode, pickup: string, ret: string): Estimate | null {
  const offer = v.services[service];
  if (!offer?.enabled) return null;
  const days = rentalDays(pickup, ret);
  if (days === null) return null;
  return { days, perDay: offer.pricePerDay, total: days * offer.pricePerDay };
}
