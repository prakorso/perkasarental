import { normalizePhone } from "./format";

export type ServiceType = "self-drive" | "with-driver";

export interface InquiryValues {
  name: string;
  phone: string;
  vehicleId: string;
  startDate: string; // yyyy-mm-dd
  endDate: string;
  service: ServiceType;
  notes: string;
}

export type InquiryErrors = Partial<Record<"name" | "phone" | "vehicleId" | "startDate" | "endDate", string>>;

/** yyyy-mm-dd untuk tanggal lokal (bukan UTC). */
export function toISODate(d: Date): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}`;
}

export function validateInquiry(v: InquiryValues, today: string, knownVehicleIds: string[]): InquiryErrors {
  const e: InquiryErrors = {};
  if (v.name.trim().length < 2) e.name = "Nama lengkap wajib diisi.";
  if (!v.phone.trim()) e.phone = "Nomor WhatsApp wajib diisi.";
  else if (!normalizePhone(v.phone)) e.phone = "Nomor tidak valid. Contoh: 081234567890.";
  if (!v.vehicleId || !knownVehicleIds.includes(v.vehicleId)) e.vehicleId = "Pilih unit kendaraan.";
  if (!v.startDate) e.startDate = "Tanggal mulai wajib diisi.";
  else if (v.startDate < today) e.startDate = "Tanggal mulai tidak boleh sebelum hari ini.";
  if (!v.endDate) e.endDate = "Tanggal selesai wajib diisi.";
  else if (v.startDate && v.endDate < v.startDate) e.endDate = "Tanggal selesai tidak boleh sebelum tanggal mulai.";
  return e;
}
