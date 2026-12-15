import { SERVICE_LABEL, type ServiceCode } from "../types";
import { formatRupiah } from "./format";
import type { Estimate } from "./pricing";

export interface BookingInput {
  name: string;
  phone: string;
  vehicleName: string;
  service: ServiceCode;
  pickupDate: string;
  returnDate: string;
  location: string;
  notes: string;
  estimate: Estimate | null;
}

const ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

/** Kode referensi singkat agar admin bisa mencari percakapan ini. */
export function makeLeadCode(rand: () => number = Math.random): string {
  let s = "";
  for (let i = 0; i < 6; i++) s += ALPHABET[Math.floor(rand() * ALPHABET.length)];
  return `GP-${s}`;
}

export function buildMessage(input: BookingInput, code: string): string {
  const lines = [
    "Halo Garasi Perkasa, saya ingin menyewa mobil.",
    `Kode: ${code}`,
    `Nama: ${input.name.trim()}`,
    `No. WA: ${input.phone}`,
    `Unit: ${input.vehicleName}`,
    `Layanan: ${SERVICE_LABEL[input.service]}`,
    `Ambil: ${input.pickupDate}`,
    `Kembali: ${input.returnDate}`,
  ];
  if (input.location.trim()) lines.push(`Lokasi: ${input.location.trim()}`);
  if (input.notes.trim()) lines.push(`Catatan: ${input.notes.trim()}`);
  if (input.estimate)
    lines.push(`Estimasi: ${formatRupiah(input.estimate.total)} (${input.estimate.days} hari x ${formatRupiah(input.estimate.perDay)})`);
  lines.push("Saya setuju data ini dipakai untuk memproses pemesanan. Mohon info dokumen yang perlu disiapkan.");
  return lines.join("\n");
}

/** `number` harus berformat internasional tanpa "+" (mis. 6281234567890). */
export function buildWhatsAppUrl(number: string, message: string): string {
  return `https://wa.me/${number}?text=${encodeURIComponent(message)}`;
}

export function configuredNumber(raw: string | undefined): string | null {
  const d = (raw ?? "").replace(/\D/g, "");
  return /^\d{8,15}$/.test(d) ? d : null;
}
