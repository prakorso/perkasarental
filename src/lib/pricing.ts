import type { Vehicle } from "../data/vehicles";
import type { ServiceType } from "./validation";

/** Jumlah hari sewa = selisih tanggal (blok 24 jam dari jam mulai; jam selesai = jam mulai). 10→12 Jan = 2 hari. 0 jika belum valid. */
export function rentalDays(start: string, end: string): number {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start) || !/^\d{4}-\d{2}-\d{2}$/.test(end)) return 0;
  const d = (Date.parse(end + "T00:00:00Z") - Date.parse(start + "T00:00:00Z")) / 86400000;
  return Number.isFinite(d) && d >= 1 ? d : 0;
}

/** Estimasi harga (bukan penawaran final). */
export function estimate(v: Vehicle | undefined, service: ServiceType, start: string, end: string) {
  const perDay = v ? v.pricePerDay + (service === "with-driver" ? v.driverPerDay : 0) : 0;
  const days = rentalDays(start, end);
  return { perDay, days, total: perDay * days };
}
