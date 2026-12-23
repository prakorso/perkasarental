import { useSyncExternalStore } from "react";
import { billedDays, addMinutes, lateFee, returnTimeError, canTransition, fromMs, nextCode, STATUS_LABEL, type RentalStatus } from "../lib/rental";
import type { NotifKind } from "../lib/notify";
import { normalizePhone } from "../lib/format";
import { flowDb } from "../lib/api";

/**
 * Penyimpanan LOKAL (localStorage di browser ini) untuk prototipe alur v2.
 * Antarmuka (fungsi di bawah) sengaja dibuat setipe dengan yang nanti dipakai Supabase,
 * sehingga layar tidak perlu diubah saat database dipasang (Fase 8).
 */
export interface RCustomer { id: string; code: string; name: string; whatsapp: string; createdAt: string }
export interface Rental {
  id: string; code: string; customerId: string; vehicleId: string; service: "self_drive" | "with_driver";
  startAt: string; endAt: string; dailyRate: number; driverRate: number;
  address: string; distanceKm: number | null; deliveryFee: number | null; deliveryLocked: boolean;
  docsApproved: boolean; collateralRecorded: boolean;
  status: RentalStatus; source: "wa" | "website" | "form"; formToken?: string; notes: string; createdAt: string;
  requestedVehicle?: string; vehicleName?: string; mapLink?: string; docs?: { ktp: string; kk: string; sim: string }; termsAcceptedAt?: string;
  docReview?: Record<"ktp" | "kk" | "sim", "pending" | "ok" | "rejected">; docRejectReason?: string; handoverVerified?: boolean;
  agreement?: { version: string; hash: string; signedAt: string; signature: string; signaturePath?: string; ua: string };
  collateral?: { model: string; plate: string; owner: string; condition: string; stnkChecked: boolean; photo: boolean; photoPath?: string; recordedAt: string; returnedAt?: string };
  lateFeeAmount?: number; returnCorrections?: { at: string; from: string; to: string; reason: string }[];
  lateConfirmed?: boolean; notif?: Partial<Record<NotifKind, { at: string; state: "sent" | "skipped" }>>;
  startedAt?: string; returnedAt?: string; events: { at: string; text: string }[];
}
interface State { customers: RCustomer[]; rentals: Rental[] }

const KEY = "perkasa.rentalflow.v1";
const nowLocal = () => fromMs(Date.now());
let state: State = flowDb ? { customers: [], rentals: [] } : load();
const subs = new Set<() => void>();

function load(): State {
  try { const raw = localStorage.getItem(KEY); if (raw) return JSON.parse(raw) as State; } catch { /* abaikan */ }
  return { customers: [], rentals: [] };
}
function commit(next: State) { state = next; if (!flowDb) { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch { /* penuh/diblokir */ } } subs.forEach((f) => f()); }
const subscribe = (f: () => void) => { subs.add(f); return () => { subs.delete(f); }; };
export const useRentalState = (): State => useSyncExternalStore(subscribe, () => state);

/** Bentuk yang dibaca aturan inti (turunan: surat sudah ditandatangani?). */
export const asLike = (r: Rental) => ({ ...r, agreementSigned: !!r.agreement, collateralPending: !!r.collateral && !r.collateral.returnedAt });

export const findCustomerByPhone = (phone: string): RCustomer | undefined => {
  const n = normalizePhone(phone); return n ? state.customers.find((c) => c.whatsapp === n) : undefined;
};

export interface NewRental {
  name: string; whatsapp: string; vehicleId: string; service: Rental["service"]; startAt: string; endAt: string;
  dailyRate: number; driverRate: number; address: string; distanceKm: number | null; notes: string;
}
export function createRental(i: NewRental): { ok: true; rental: Rental; customer: RCustomer; isNew: boolean } | { ok: false; reason: string } {
  const wa = normalizePhone(i.whatsapp);
  if (!wa) return { ok: false, reason: "Nomor WhatsApp tidak valid." };
  if (i.name.trim().length < 2) return { ok: false, reason: "Isi nama customer." };
  if (billedDays(i.startAt, i.endAt) < 1) return { ok: false, reason: "Jam selesai harus setelah jam mulai." };
  let customer = findCustomerByPhone(i.whatsapp); const isNew = !customer;
  if (!customer) customer = { id: crypto.randomUUID(), code: nextCode("CUS", state.customers.map((c) => c.code)), name: i.name.trim(), whatsapp: wa, createdAt: nowLocal() };
  const rental: Rental = {
    id: crypto.randomUUID(), code: nextCode("RN", state.rentals.map((r) => r.code)), customerId: customer.id, vehicleId: i.vehicleId, service: i.service,
    startAt: i.startAt, endAt: i.endAt, dailyRate: i.dailyRate, driverRate: i.driverRate, address: i.address.trim(), distanceKm: i.distanceKm,
    deliveryFee: null, deliveryLocked: false, docsApproved: false, collateralRecorded: false, status: "new_inquiry", source: "wa",
    notes: i.notes.trim(), createdAt: nowLocal(), events: [{ at: nowLocal(), text: "Booking dibuat admin dari chat WhatsApp." }],
  };
  if (flowDb) rental.code = `BK-${crypto.randomUUID().replace(/-/g, "").slice(0, 6).toUpperCase()}`;
  commit({ customers: isNew ? [...state.customers, customer] : state.customers, rentals: [rental, ...state.rentals] });
  if (flowDb) void write(() => insertRemote(rental, customer, isNew));
  return { ok: true, rental, customer, isNew };
}

export interface FormSubmission {
  name: string; whatsapp: string; vehicleId: string; requestedVehicle: string; service: Rental["service"]; startAt: string; endAt: string;
  dailyRate: number; driverRate: number; address: string; mapLink: string; notes: string; docs: { ktp: string; kk: string; sim: string }; ref?: string;
}
/** Dipanggil form customer. Di Fase 8 diganti RPC Supabase dengan tanda tangan yang sama. */
export function submitRentalForm(i: FormSubmission): { ok: true; rentalCode: string; customerCode: string; isNew: boolean } | { ok: false; reason: string } {
  const wa = normalizePhone(i.whatsapp);
  if (!wa) return { ok: false, reason: "Nomor WhatsApp tidak valid." };
  if (billedDays(i.startAt, i.endAt) < 1) return { ok: false, reason: "Jam selesai harus setelah jam mulai." };
  const existing = i.ref ? state.rentals.find((r) => r.code === i.ref && (!r.docs || r.docRejectReason)) : undefined;
  if (existing) {
    const c = state.customers.find((x) => x.id === existing.customerId);
    if (!c || c.whatsapp !== wa) return { ok: false, reason: "Nomor WhatsApp tidak cocok dengan permintaan awal." };
    patchRental(existing.id, { vehicleId: i.vehicleId, vehicleName: i.requestedVehicle, requestedVehicle: i.requestedVehicle, service: i.service, startAt: i.startAt, endAt: i.endAt, dailyRate: i.dailyRate, driverRate: i.driverRate, address: i.address.trim(), mapLink: i.mapLink.trim() || undefined, notes: i.notes.trim(), docs: i.docs, termsAcceptedAt: nowLocal(), docReview: { ktp: "pending", kk: "pending", sim: "pending" }, docRejectReason: undefined, docsApproved: false }, existing.docs ? "Customer mengunggah ulang dokumen. Perlu review admin." : "Customer melengkapi form detail (alamat, KTP, KK, SIM). Perlu review admin.");
    return { ok: true, rentalCode: existing.code, customerCode: c.code, isNew: false };
  }
  let customer = findCustomerByPhone(i.whatsapp); const isNew = !customer;
  if (!customer) customer = { id: crypto.randomUUID(), code: nextCode("CUS", state.customers.map((c) => c.code)), name: i.name.trim(), whatsapp: wa, createdAt: nowLocal() };
  const rental: Rental = {
    id: crypto.randomUUID(), code: nextCode("RN", state.rentals.map((r) => r.code)), customerId: customer.id, vehicleId: i.vehicleId, vehicleName: i.requestedVehicle, service: i.service,
    startAt: i.startAt, endAt: i.endAt, dailyRate: i.dailyRate, driverRate: i.driverRate, address: i.address.trim(), distanceKm: null,
    deliveryFee: null, deliveryLocked: false, docsApproved: false, collateralRecorded: false, status: "new_inquiry", source: "form",
    notes: i.notes.trim(), createdAt: nowLocal(), requestedVehicle: i.requestedVehicle, mapLink: i.mapLink.trim() || undefined, docs: i.docs, termsAcceptedAt: nowLocal(), docReview: { ktp: "pending", kk: "pending", sim: "pending" },
    events: [{ at: nowLocal(), text: "Customer mengisi form booking (dokumen KTP, KK, SIM terlampir)." }],
  };
  commit({ customers: isNew ? [...state.customers, customer] : state.customers, rentals: [rental, ...state.rentals] });
  return { ok: true, rentalCode: rental.code, customerCode: customer.code, isNew };
}

export interface InquiryInput { name: string; whatsapp: string; vehicleId: string; requestedVehicle: string; service: Rental["service"]; startDate: string; startTime: string; endDate: string; dailyRate: number; driverRate: number; notes: string }
/** Form permintaan singkat di homepage. Jam mulai dari customer; jam selesai = jam mulai. */
export function createInquiry(i: InquiryInput): { code: string } | null {
  const wa = normalizePhone(i.whatsapp); if (!wa) return null;
  let customer = findCustomerByPhone(i.whatsapp);
  if (!customer) customer = { id: crypto.randomUUID(), code: nextCode("CUS", state.customers.map((c) => c.code)), name: i.name.trim(), whatsapp: wa, createdAt: nowLocal() };
  const rental: Rental = {
    id: crypto.randomUUID(), code: nextCode("RN", state.rentals.map((r) => r.code)), customerId: customer.id, vehicleId: i.vehicleId, vehicleName: i.requestedVehicle, service: i.service,
    startAt: `${i.startDate}T${i.startTime}`, endAt: `${i.endDate}T${i.startTime}`, dailyRate: i.dailyRate, driverRate: i.driverRate, address: "", distanceKm: null,
    deliveryFee: null, deliveryLocked: false, docsApproved: false, collateralRecorded: false, status: "new_inquiry", source: "website",
    notes: i.notes.trim(), createdAt: nowLocal(), requestedVehicle: i.requestedVehicle, events: [{ at: nowLocal(), text: "Permintaan masuk dari form website." }],
  };
  commit({ customers: state.customers.includes(customer) ? state.customers : [...state.customers, customer], rentals: [rental, ...state.rentals] });
  return { code: rental.code };
}

/** Data awal untuk form detail dari kode permintaan (?ref=). Hanya yang belum punya dokumen. */
export function prefillFromRef(code: string): { name: string; whatsapp: string; vehicleId: string; requestedVehicle: string; service: Rental["service"]; startAt: string; endAt: string; notes: string; rejectReason?: string } | null {
  const r = state.rentals.find((x) => x.code === code && (!x.docs || x.docRejectReason)); if (!r) return null;
  const c = state.customers.find((x) => x.id === r.customerId); if (!c) return null;
  return { name: c.name, whatsapp: c.whatsapp, vehicleId: r.vehicleId, requestedVehicle: r.requestedVehicle ?? "", service: r.service, startAt: r.startAt, endAt: r.endAt, notes: r.notes, rejectReason: r.docRejectReason };
}

export function patchRental(id: string, patch: Partial<Rental>, event?: string) {
  commit({ ...state, rentals: state.rentals.map((r) => (r.id === id ? { ...r, ...patch, events: event ? [...r.events, { at: nowLocal(), text: event }] : r.events } : r)) });
  if (flowDb) void write(async () => (await import("./rentalRemote")).push(id, patch, event));
}

/* ---------- Sinkronisasi database (hanya bila flowDb) ---------- */
const errSubs = new Set<(msg: string) => void>();
export const onRentalError = (f: (msg: string) => void) => { errSubs.add(f); return () => { errSubs.delete(f); }; };
let pending = 0; let timer: number | undefined; let syncing = false;
/** Jalankan tulis ke server; bila gagal, tampilkan pesan dan muat ulang data dari server (membatalkan perubahan optimistis). */
async function write(fn: () => Promise<string | null>) {
  pending++;
  try { const err = await fn(); if (err) { errSubs.forEach((f) => f(err)); await refresh(true); } }
  finally { pending--; }
}
async function insertRemote(r: Rental, c: RCustomer, isNew: boolean): Promise<string | null> {
  const { supabase } = await import("./supabase");
  let cid = c.id;
  if (isNew) {
    const { data, error } = await supabase!.from("customers").upsert({ name: c.name, whatsapp: c.whatsapp }, { onConflict: "whatsapp" }).select("id,code").single();
    if (error) return "Gagal menyimpan customer ke server."; cid = data.id;
  }
  const s = r.startAt, e = r.endAt;
  const { error } = await supabase!.from("bookings").insert({
    id: r.id, code: r.code, customer_id: cid, requested_vehicle: r.vehicleName || r.requestedVehicle || "Belum dipilih", vehicle_id: r.vehicleId || null, service: r.service,
    start_at: `${s}:00+07:00`, end_at: `${e}:00+07:00`, daily_rate: r.dailyRate, driver_rate: r.driverRate, address: r.address || null, distance_km: r.distanceKm,
    customer_notes: r.notes || null, source: { channel: "admin_wa" },
  });
  if (error) return "Gagal menyimpan booking ke server.";
  await (await import("./rentalRemote")).push(r.id, {}, "Booking dibuat admin dari chat WhatsApp.");
  return null;
}
export async function refresh(force = false) {
  if (!flowDb || syncing || (pending > 0 && !force)) return;
  syncing = true;
  try {
    const { loadAll } = await import("./rentalRemote");
    const d = await loadAll(); if (pending === 0 || force) commit(d);
  } catch { /* jaringan putus: tampilkan data terakhir */ } finally { syncing = false; }
}
/** Mulai memuat + polling 30 dtk + muat ulang saat tab kembali aktif. Mengembalikan fungsi berhenti. */
export function startRentalSync(): () => void {
  if (!flowDb) return () => {};
  void refresh();
  timer = window.setInterval(() => void refresh(), 30000);
  const onVis = () => { if (document.visibilityState === "visible") void refresh(); };
  document.addEventListener("visibilitychange", onVis);
  return () => { window.clearInterval(timer); document.removeEventListener("visibilitychange", onVis); };
}

export function transition(id: string, next: RentalStatus, returnedAt?: string): { ok: true } | { ok: false; reason: string } {
  const r = state.rentals.find((x) => x.id === id); if (!r) return { ok: false, reason: "Booking tidak ditemukan." };
  const g = canTransition(asLike(r), next, state.rentals.map(asLike), returnedAt);
  if (!g.ok) return g;
  const patch: Partial<Rental> = { status: next };
  if (next === "active") {
    // waktu mulai = saat admin menekan Submit; selesai = mulai + durasi yang disepakati
    const dur = Math.round((Date.parse(r.endAt + ":00+07:00") - Date.parse(r.startAt + ":00+07:00")) / 60000);
    patch.startedAt = nowLocal(); patch.startAt = patch.startedAt; patch.endAt = addMinutes(patch.startedAt, dur);
  }
  if (next === "returned") {
    const bad = returnTimeError(r.startedAt, returnedAt ?? "", nowLocal()); if (bad) return { ok: false, reason: bad };
    patch.returnedAt = returnedAt; patch.lateFeeAmount = lateFee(r.endAt, returnedAt!, r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0));
  }
  patchRental(id, patch, `Status → ${STATUS_LABEL[next]}${next === "active" ? " (sewa dimulai, jam selesai dihitung ulang)" : ""}.`);
  return { ok: true };
}

export function markNotif(id: string, kind: NotifKind, state: "sent" | "skipped") {
  const r = state_().rentals.find((x) => x.id === id); if (!r) return;
  patchRental(id, { notif: { ...r.notif, [kind]: { at: nowLocal(), state } } }, `Notifikasi WA "${kind}" ${state === "sent" ? "dikirim (dibuka di WhatsApp)" : "dilewati"}.`);
}
export const confirmLate = (id: string) => patchRental(id, { lateConfirmed: true, status: "overdue" }, "Admin menyatakan unit belum kembali. Status Terlambat; pesan terlambat masuk antrian WA.");

/** Koreksi waktu unit kembali (mis. admin lupa submit). Wajib alasan; tercatat di riwayat; denda dihitung ulang. Tidak mengirim pesan ke customer. */
export function correctReturn(id: string, to: string, reason: string): { ok: true } | { ok: false; reason: string } {
  const r = state_().rentals.find((x) => x.id === id); if (!r || !r.returnedAt) return { ok: false, reason: "Booking belum berstatus dikembalikan." };
  if (reason.trim().length < 5) return { ok: false, reason: "Tulis alasan koreksi (minimal 5 huruf)." };
  const bad = returnTimeError(r.startedAt, to, nowLocal()); if (bad) return { ok: false, reason: bad };
  if (to === r.returnedAt) return { ok: false, reason: "Waktu sama dengan yang tercatat." };
  const fee = lateFee(r.endAt, to, r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0));
  patchRental(id, { returnedAt: to, lateFeeAmount: fee, returnCorrections: [...(r.returnCorrections ?? []), { at: nowLocal(), from: r.returnedAt, to, reason: reason.trim() }] },
    `Koreksi waktu kembali ${r.returnedAt} → ${to}. Alasan: ${reason.trim()}. Denda menjadi Rp${fee}.`);
  return { ok: true };
}
const state_ = () => state;

export function resetRentalDemo() { commit({ customers: [], rentals: [] }); }
