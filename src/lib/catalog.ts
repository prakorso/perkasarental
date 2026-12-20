import { vehicles as demoVehicles, type Vehicle } from "../data/vehicles";

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/**
 * Katalog unit yang ditampilkan di website.
 * - Tanpa backend (mode demo): data contoh dari data/vehicles.ts.
 * - Dengan backend: dari database (RPC get_public_vehicles). Gagal dimuat → `failed` = true
 *   (tidak menampilkan harga contoh di situs sungguhan).
 */
export const catalog: { vehicles: Vehicle[]; failed: boolean } = { vehicles: demoVehicles, failed: false };

interface Row { id: string; name: string; seats: number; transmission: "manual" | "automatic"; price_per_day: number; driver_price_per_day: number; image_url: string | null }

export async function loadCatalog(timeoutMs = 3000) {
  if (!url || !key) return;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/get_public_vehicles`, {
      method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: "{}",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (!res.ok) throw new Error(String(res.status));
    const rows = (await res.json()) as Row[];
    if (!Array.isArray(rows)) throw new Error("format");
    catalog.vehicles = rows.map((r) => ({
      id: r.id, name: r.name, seats: r.seats, transmission: r.transmission === "automatic" ? "Automatic" : "Manual",
      pricePerDay: r.price_per_day, driverPerDay: r.driver_price_per_day, image: r.image_url,
    }));
    catalog.failed = false;
  } catch { catalog.vehicles = []; catalog.failed = true; }
}
