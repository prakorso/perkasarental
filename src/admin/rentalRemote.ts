import { supabase } from "./supabase";
import { signedDocUrl, uploadAdminFile } from "./docAccess";
import { fromMs } from "../lib/rental";
import type { RCustomer, Rental } from "./rentalStore";

/**
 * Lapisan Supabase untuk alur sewa v2 (Fase 8d). rentalStore tetap menjadi cache sinkron untuk layar;
 * modul ini memuat data dari database, menulis perubahan (write-through), dan memetakan baris <-> Rental.
 */
const SELECT = "*, customer:customers(id,code,name,whatsapp,created_at), vehicle:vehicles(name), events:booking_events(event,data,created_at)";
const toTs = (local: string) => `${local}:00+07:00`;
const fromTs = (ts: string) => fromMs(Date.parse(ts));
const urlCache = new Map<string, string>(); // path -> url (tanda tangan / pratinjau)

type Row = Record<string, any>; // eslint-disable-line @typescript-eslint/no-explicit-any

const EVENT_TEXT: Record<string, string> = {
  inquiry_submitted: "Permintaan masuk dari form.", rental_form_updated: "Customer memperbarui form detail.",
  docs_uploaded: "Customer mengunggah dokumen. Perlu review admin.", hold_expired: "Hold unit kedaluwarsa.",
};
const eventText = (e: Row): string => (e.event === "note" ? String(e.data?.text ?? "") : EVENT_TEXT[e.event] ?? String(e.event));

export function mapRow(r: Row): { rental: Rental; customer: RCustomer } {
  const c = r.customer as Row;
  const agr = r.agreement as Row | null; const col = r.collateral as Row | null;
  const channel = (r.source as Row | null)?.channel;
  const rental: Rental = {
    id: r.id, code: r.code, customerId: r.customer_id, vehicleId: r.vehicle_id ?? "", service: r.service,
    startAt: r.start_at ? fromTs(r.start_at) : `${r.start_date}T${(r.start_time ?? "00:00").slice(0, 5)}`, endAt: r.end_at ? fromTs(r.end_at) : `${r.end_date}T${(r.start_time ?? "00:00").slice(0, 5)}`,
    dailyRate: r.daily_rate ?? 0, driverRate: r.driver_rate ?? 0, address: r.address ?? "", distanceKm: r.distance_km == null ? null : Number(r.distance_km),
    deliveryFee: r.delivery_fee ?? null, deliveryLocked: !!r.delivery_locked, docsApproved: !!r.docs_approved, collateralRecorded: !!col,
    status: r.status, source: channel === "form_detail" ? "form" : channel === "admin_wa" ? "wa" : "website", notes: r.customer_notes ?? "", createdAt: fromTs(r.created_at),
    requestedVehicle: r.requested_vehicle, vehicleName: r.vehicle?.name ?? r.requested_vehicle, mapLink: r.map_link ?? undefined,
    docs: r.docs ?? undefined, termsAcceptedAt: r.terms_accepted_at ? fromTs(r.terms_accepted_at) : undefined,
    docReview: r.doc_review ?? undefined, docRejectReason: r.doc_reject_reason ?? undefined, handoverVerified: !!r.handover_verified,
    agreement: agr ? { version: agr.version, hash: agr.hash, signedAt: agr.signedAt, ua: agr.ua ?? "", signature: urlCache.get(agr.signaturePath) ?? "", signaturePath: agr.signaturePath } : undefined,
    collateral: col ? { model: col.model, plate: col.plate, owner: col.owner, condition: col.condition ?? "", stnkChecked: !!col.stnkChecked, photo: !!col.photoPath, photoPath: col.photoPath, recordedAt: col.recordedAt, returnedAt: col.returnedAt } : undefined,
    lateFeeAmount: r.late_fee_amount ?? undefined, returnCorrections: r.return_corrections?.length ? r.return_corrections : undefined,
    lateConfirmed: !!r.late_confirmed, notif: Object.keys(r.notif ?? {}).length ? r.notif : undefined,
    startedAt: r.started_at ? fromTs(r.started_at) : undefined, returnedAt: r.returned_at ? fromTs(r.returned_at) : undefined,
    formToken: r.form_token,
    events: ((r.events as Row[]) ?? []).sort((a, b) => a.created_at.localeCompare(b.created_at)).map((e) => ({ at: fromTs(e.created_at), text: eventText(e) })),
  };
  return { rental, customer: { id: c.id, code: c.code, name: c.name, whatsapp: c.whatsapp, createdAt: fromTs(c.created_at) } };
}

export async function loadAll(): Promise<{ customers: RCustomer[]; rentals: Rental[] }> {
  const { data, error } = await supabase!.from("bookings").select(SELECT).order("created_at", { ascending: false });
  if (error) throw new Error(error.message);
  const rows = (data ?? []).map((r) => mapRow(r as Row));
  // tautan tanda tangan (1 jam) untuk tampilan
  await Promise.all(rows.filter((x) => x.rental.agreement?.signaturePath && !x.rental.agreement.signature).map(async (x) => {
    const p = x.rental.agreement!.signaturePath!; const u = await signedDocUrl(p, 3600); if (u) { urlCache.set(p, u); x.rental.agreement!.signature = u; }
  }));
  const seen = new Map<string, RCustomer>(); rows.forEach((x) => seen.set(x.customer.id, x.customer));
  return { customers: [...seen.values()], rentals: rows.map((x) => x.rental) };
}

/** Terjemahkan patch Rental ke kolom database. Mengunggah tanda tangan/foto bila perlu. */
async function toRow(id: string, p: Partial<Rental>): Promise<Row> {
  const o: Row = {};
  if (p.status !== undefined) o.status = p.status;
  if (p.vehicleId !== undefined) o.vehicle_id = p.vehicleId || null;
  if (p.service !== undefined) o.service = p.service;
  if (p.startAt !== undefined) o.start_at = toTs(p.startAt);
  if (p.endAt !== undefined) o.end_at = toTs(p.endAt);
  if (p.dailyRate !== undefined) o.daily_rate = p.dailyRate;
  if (p.driverRate !== undefined) o.driver_rate = p.driverRate;
  if (p.address !== undefined) o.address = p.address || null;
  if (p.mapLink !== undefined) o.map_link = p.mapLink || null;
  if (p.distanceKm !== undefined) o.distance_km = p.distanceKm;
  if (p.deliveryFee !== undefined) o.delivery_fee = p.deliveryFee;
  if (p.deliveryLocked !== undefined) o.delivery_locked = p.deliveryLocked;
  if (p.docsApproved !== undefined) o.docs_approved = p.docsApproved;
  if (p.docReview !== undefined) o.doc_review = p.docReview;
  if (p.docRejectReason !== undefined) o.doc_reject_reason = p.docRejectReason ?? null;
  if (p.handoverVerified !== undefined) o.handover_verified = p.handoverVerified;
  if (p.notes !== undefined) o.customer_notes = p.notes || null;
  if (p.startedAt !== undefined) o.started_at = p.startedAt ? toTs(p.startedAt) : null;
  if (p.returnedAt !== undefined) o.returned_at = p.returnedAt ? toTs(p.returnedAt) : null;
  if (p.lateFeeAmount !== undefined) o.late_fee_amount = p.lateFeeAmount;
  if (p.returnCorrections !== undefined) o.return_corrections = p.returnCorrections;
  if (p.lateConfirmed !== undefined) o.late_confirmed = p.lateConfirmed;
  if (p.notif !== undefined) o.notif = p.notif;
  if (p.agreement !== undefined) {
    const a = p.agreement; let path = a.signaturePath;
    if (!path && a.signature.startsWith("data:")) {
      const blob = await (await fetch(a.signature)).blob();
      path = await uploadAdminFile(id, "signature", blob); urlCache.set(path, a.signature);
    }
    o.agreement = { version: a.version, hash: a.hash, signedAt: a.signedAt, ua: a.ua, signaturePath: path };
  }
  if (p.collateral !== undefined) {
    const c = p.collateral; o.collateral = { model: c.model, plate: c.plate, owner: c.owner, condition: c.condition, stnkChecked: c.stnkChecked, photoPath: c.photoPath, recordedAt: c.recordedAt, returnedAt: c.returnedAt };
  }
  return o;
}

let actor: string | null | undefined;
/** Tulis perubahan + catatan riwayat. Mengembalikan pesan galat ramah, atau null bila sukses. */
export async function push(id: string, patch: Partial<Rental>, event?: string): Promise<string | null> {
  try {
    const row = await toRow(id, patch);
    if (Object.keys(row).length) {
      const { error } = await supabase!.from("bookings").update(row).eq("id", id);
      if (error) return friendly(error.message);
    }
    if (event) {
      if (actor === undefined) actor = (await supabase!.auth.getUser()).data.user?.id ?? null;
      await supabase!.from("booking_events").insert({ booking_id: id, actor, event: "note", data: { text: event } });
    }
    return null;
  } catch (e) { return friendly(String((e as Error).message ?? e)); }
}

export function friendly(msg: string): string {
  if (msg.includes("unit_not_available")) return `Unit tidak tersedia di jadwal itu (${msg.split("unit_not_available:")[1]?.trim() ?? "bentrok dengan booking lain"}).`;
  if (msg.includes("owner_confirmation_required")) return "Unit rekanan: butuh konfirmasi pemilik sebelum booking dikonfirmasi.";
  if (msg.includes("vehicle_required")) return "Pilih unit dulu.";
  if (msg.includes("row-level security") || msg.includes("permission")) return "Tidak punya izin. Masuk ulang sebagai Owner.";
  return "Perubahan gagal disimpan ke server. Data dimuat ulang.";
}

export const previewUrl = (path: string) => signedDocUrl(path, 300);
