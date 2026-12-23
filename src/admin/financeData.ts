import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { billedDays } from "../lib/rental";
import type { Rental } from "./rentalStore";

export type PayType = "sewa" | "antar" | "denda" | "tambahan" | "refund";
export type Method = "tunai" | "transfer" | "qris";
export interface Payment { id: string; code: string; booking_id: string; type: PayType; method: Method; amount: number; paid_on: string; note: string | null }
export interface Expense { id: string; code: string; spent_on: string; category: string; amount: number; method: Method; vehicle_id: string | null; notes: string | null }
export interface MaintCost { id: string; vehicle_id: string; type: string; start_date: string; cost: number }

export const PAY_LABEL: Record<PayType, string> = { sewa: "Pembayaran Sewa", antar: "Ongkos Antar", denda: "Denda Keterlambatan", tambahan: "Biaya Tambahan", refund: "Refund" };
export const METHOD_LABEL: Record<Method, string> = { tunai: "Tunai", transfer: "Transfer", qris: "QRIS" };
export const EXPENSE_CATS = ["Gaji Driver", "BBM", "Cuci & Detailing", "Pajak & Asuransi", "Operasional Kantor", "Lainnya"] as const;

/** Nilai bertanda: refund mengurangi pemasukan. */
export const signed = (p: Pick<Payment, "type" | "amount">): number => (p.type === "refund" ? -p.amount : p.amount);
export const monthOf = (isoDate: string): string => isoDate.slice(0, 7);
/** Tagihan sebuah sewa: tarif × hari (+ sopir) + ongkos antar + denda. */
export const billedOf = (r: Pick<Rental, "startAt" | "endAt" | "dailyRate" | "driverRate" | "service" | "deliveryFee" | "lateFeeAmount">): number =>
  billedDays(r.startAt, r.endAt) * (r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0)) + (r.deliveryFee ?? 0) + (r.lateFeeAmount ?? 0);
export const paidOf = (payments: Payment[], bookingId: string): number => payments.filter((p) => p.booking_id === bookingId).reduce((s, p) => s + signed(p), 0);
/** Sewa yang unitnya sudah/sedang di tangan customer dan masih ada sisa tagihan. */
export const OWING_STATUSES = ["ready_for_handover", "active", "overdue", "returned", "completed"];

export function sumByMonth<T>(rows: T[], dateOf: (r: T) => string, valueOf: (r: T) => number): Record<string, number> {
  const out: Record<string, number> = {};
  for (const r of rows) { const m = monthOf(dateOf(r)); out[m] = (out[m] ?? 0) + valueOf(r); }
  return out;
}
export const addMonths = (ym: string, n: number): string => new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)).toISOString().slice(0, 7);

/** Muat pembayaran, biaya, dan biaya perawatan selesai. Hanya aktif bila `enabled`. */
export function useFinance(enabled: boolean) {
  const [s, setS] = useState<{ payments: Payment[]; expenses: Expense[]; maint: MaintCost[]; loading: boolean; error: boolean }>({ payments: [], expenses: [], maint: [], loading: true, error: false });
  const reload = useCallback(async () => {
    if (!enabled) return;
    const [p, e, m] = await Promise.all([
      supabase!.from("payments").select("id,code,booking_id,type,method,amount,paid_on,note").order("paid_on", { ascending: false }).order("created_at", { ascending: false }),
      supabase!.from("expenses").select("id,code,spent_on,category,amount,method,vehicle_id,notes").order("spent_on", { ascending: false }).order("created_at", { ascending: false }),
      supabase!.from("maintenance_records").select("id,vehicle_id,type,start_date,cost").eq("status", "done"),
    ]);
    if (p.error || e.error || m.error) return setS((x) => ({ ...x, loading: false, error: true }));
    const num = <T extends { amount?: unknown; cost?: unknown }>(r: T) => ({ ...r, ...(r.amount !== undefined ? { amount: Number(r.amount) } : {}), ...(r.cost !== undefined ? { cost: Number(r.cost) } : {}) });
    setS({ payments: (p.data ?? []).map(num) as Payment[], expenses: (e.data ?? []).map(num) as Expense[], maint: (m.data ?? []).map(num) as MaintCost[], loading: false, error: false });
  }, [enabled]);
  useEffect(() => { void reload(); }, [reload]);
  return { ...s, reload };
}
