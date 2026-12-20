/** Klien RPC publik untuk form detail customer (Fase 8c). Dipakai form saat VITE_RENTAL_FLOW=db (disambung di 8d). */
import type { DocKind } from "./docStorage";

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

export type FormErrorCode = "closed" | "invalid" | "rate_limited" | "network";
export class FormError extends Error { constructor(public code: FormErrorCode, message: string) { super(message); } }

export interface RentalFormData {
  code: string; name: string; whatsapp: string; vehicleId: string | null; requestedVehicle: string; service: "self_drive" | "with_driver";
  startAt: string; endAt: string; notes: string; address: string; mapLink: string; rejectReason: string | null;
  hasDocs: boolean; docsApproved: boolean; scheduleLocked: boolean; closed: boolean;
}
export interface RentalFormInput {
  token?: string; name?: string; whatsapp?: string; vehicleId: string | null; service: "self_drive" | "with_driver";
  startDate: string; startTime: string; endDate: string; address: string; mapLink: string; notes: string; consent: boolean; website?: string;
}
export interface RentalFormResult { code: string; token: string | null; customerCode: string | null; isNew: boolean }

/** Pesan galat database → kode & pesan ramah. */
export function mapFormError(msg: string): FormError {
  if (msg.includes("rate_limited")) return new FormError("rate_limited", "Terlalu banyak permintaan. Coba lagi nanti.");
  if (msg.includes("form_closed") || msg.includes("invalid_token")) return new FormError("closed", "Tautan form ini sudah tidak berlaku. Hubungi admin Perkasa Rent.");
  if (msg.includes("doc_missing") || msg.includes("invalid_docs")) return new FormError("invalid", "Dokumen belum lengkap terunggah. Coba kirim ulang.");
  if (msg.includes("consent_required")) return new FormError("invalid", "Setujui syarat dan ketentuan terlebih dulu.");
  if (/invalid_/.test(msg)) return new FormError("invalid", "Data tidak valid. Periksa kembali isianmu.");
  return new FormError("network", "Permintaan gagal dikirim. Coba lagi.");
}

async function rpc<T>(fn: string, body: unknown): Promise<T> {
  if (!URL_ || !KEY) throw new FormError("network", "Layanan belum dikonfigurasi.");
  let res: Response;
  try {
    res = await fetch(`${URL_}/rest/v1/rpc/${fn}`, { method: "POST", headers: { "Content-Type": "application/json", apikey: KEY, Authorization: `Bearer ${KEY}` }, body: JSON.stringify(body) });
  } catch { throw new FormError("network", "Koneksi bermasalah. Coba lagi."); }
  if (res.ok) return (await res.json()) as T;
  const j = await res.json().catch(() => ({}));
  throw mapFormError(String(j?.message ?? ""));
}

export const getRentalForm = (token: string) => rpc<RentalFormData | null>("get_rental_form", { p_token: token });

export const submitRentalForm = (i: RentalFormInput) => rpc<RentalFormResult>("submit_rental_form", {
  p_token: i.token ?? null, p_name: i.name ?? null, p_whatsapp: i.whatsapp ?? null, p_vehicle_id: i.vehicleId, p_service: i.service,
  p_start: i.startDate || null, p_start_time: i.startTime || null, p_end: i.endDate || null, p_address: i.address, p_map_link: i.mapLink || null,
  p_notes: i.notes, p_consent: i.consent, p_website: i.website ?? "",
});

export const attachRentalDocs = (token: string, docs: Record<DocKind, string>) => rpc<boolean>("attach_rental_docs", { p_token: token, p_docs: docs });
