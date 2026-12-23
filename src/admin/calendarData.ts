import { useEffect, useState } from "react";
import { supabase } from "./supabase";
import { fromMs } from "../lib/rental";

export type CalKind = "confirmed" | "active" | "hold" | "maintenance" | "overdue";
export interface CalEvent { id: string; vehicleId: string; start: string; end: string; kind: CalKind; label: string; time: string; returning: boolean; booking: boolean }
export interface CalUnit { id: string; name: string; plate: string }

const wibDate = (ts: string) => fromMs(Date.parse(ts)).slice(0, 10);
const wibTime = (ts: string) => fromMs(Date.parse(ts)).slice(11);
const daysBetween = (a: string, b: string) => Math.round((Date.parse(b) - Date.parse(a)) / 864e5);

interface BlockRow {
  id: string; vehicle_id: string; kind: string; start_at: string; end_at: string; note: string | null; expires_at: string | null;
  booking: { code: string; status: string; customer: { name: string } | null } | null;
}

/** Peta satu blok unit di database ke acara kalender. Unit Aktif/Terlambat yang lewat jadwal diperpanjang sampai sekarang. */
export function toCalEvent(b: BlockRow, nowMs: number): CalEvent | null {
  if (b.expires_at && Date.parse(b.expires_at) <= nowMs) return null;
  const st = b.booking?.status;
  const kind: CalKind = b.kind === "hold" ? "hold" : b.kind === "booking" ? (st === "active" ? "active" : st === "overdue" ? "overdue" : "confirmed") : "maintenance";
  const late = (st === "active" || st === "overdue") && Date.parse(b.end_at) < nowMs;
  const endTs = late ? new Date(nowMs).toISOString() : b.end_at;
  const today = fromMs(nowMs).slice(0, 10);
  const end = wibDate(endTs);
  return {
    id: b.id, vehicleId: b.vehicle_id, start: wibDate(b.start_at), end, kind: late && kind === "active" ? "overdue" : kind,
    label: b.booking ? `${b.booking.customer?.name ?? "—"} · ${b.booking.code}` : b.kind === "owner_use" ? "Dipakai pemilik" : (b.note || "Perawatan"),
    time: `${wibTime(b.start_at)} – ${wibTime(b.end_at)}`, booking: !!b.booking,
    returning: (kind === "active" || kind === "overdue") && daysBetween(today, end) <= 2,
  };
}

/** Data kalender dari database (blok unit yang aktif + daftar unit). Muat ulang tiap 30 detik. */
export function useLiveCalendar(enabled: boolean): { events: CalEvent[]; units: CalUnit[]; loading: boolean; error: boolean } | null {
  const [s, setS] = useState<{ events: CalEvent[]; units: CalUnit[]; loading: boolean; error: boolean }>({ events: [], units: [], loading: true, error: false });
  useEffect(() => {
    if (!enabled) return;
    let live = true;
    const load = async () => {
      const [b, v] = await Promise.all([
        supabase!.from("vehicle_blocks").select("id,vehicle_id,kind,start_at,end_at,note,expires_at,booking:bookings(code,status,customer:customers(name))").is("released_at", null),
        supabase!.from("vehicles").select("id,name,plate,status").order("sort_order").order("created_at"),
      ]);
      if (!live) return;
      if (b.error || v.error) return setS((x) => ({ ...x, loading: false, error: true }));
      const now = Date.now();
      const events = ((b.data ?? []) as unknown as BlockRow[]).map((r) => toCalEvent(r, now)).filter((e): e is CalEvent => !!e);
      const units = (v.data ?? []).filter((u) => u.status !== "inactive" || events.some((e) => e.vehicleId === u.id)).map((u) => ({ id: u.id as string, name: u.name as string, plate: (u.plate as string | null) ?? "—" }));
      setS({ events, units, loading: false, error: false });
    };
    void load(); const t = window.setInterval(() => void load(), 30000);
    return () => { live = false; window.clearInterval(t); };
  }, [enabled]);
  return enabled ? s : null;
}

/** Susun acara satu unit ke lajur (baris) agar acara yang beririsan hari (mis. serah-terima di hari yang sama) tidak bertumpuk. */
export function assignLanes(list: { start: string; end: string }[]): number[] {
  const order = list.map((_, i) => i).sort((a, b) => list[a].start.localeCompare(list[b].start));
  const laneEnd: string[] = []; const out = new Array<number>(list.length).fill(0);
  for (const i of order) {
    let l = laneEnd.findIndex((e) => e < list[i].start); if (l < 0) { l = laneEnd.length; laneEnd.push(""); }
    laneEnd[l] = list[i].end; out[i] = l;
  }
  return out;
}
