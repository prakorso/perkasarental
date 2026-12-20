import { LATE_FULL_DAY_HOURS, LATE_HOURLY_RATE, LATE_TOLERANCE_MIN, addMinutes, toMs } from "./rental";

/**
 * Antrian notifikasi WhatsApp (Fase 6). Fungsi murni: dari data sewa + waktu sekarang -> daftar pesan yang JATUH TEMPO.
 * Pengiriman dipisah lewat `WaSender`: sekarang manual (admin klik, WhatsApp terbuka dengan pesan terisi);
 * nanti diganti pengirim WhatsApp Business API tanpa mengubah aturan jadwal.
 */
export type NotifKind = "start" | "t3h" | "t1h" | "late" | "thanks";
export const NOTIF_LABEL: Record<NotifKind, string> = {
  start: "Sewa dimulai", t3h: "Pengingat 3 jam sebelum selesai", t1h: "Tawaran perpanjang (1 jam sebelum selesai)", late: "Pemberitahuan terlambat", thanks: "Terima kasih (unit kembali)",
};

export interface NotifRental {
  id: string; code: string; status: string; startedAt?: string; endAt: string; returnedAt?: string; lateConfirmed?: boolean;
  notif?: Partial<Record<NotifKind, { at: string; state: "sent" | "skipped" }>>;
}
export interface NotifContext { name: string; unit: string }
export interface DueNotif { rentalId: string; code: string; kind: NotifKind; dueAt: string; text: string }

const hm = (s: string) => s.slice(11, 16);
const dmy = (s: string) => `${s.slice(8, 10)}/${s.slice(5, 7)}/${s.slice(0, 4)}`;
const when = (s: string) => `${dmy(s)} pukul ${hm(s)} WIB`;

export function notifText(kind: NotifKind, r: Pick<NotifRental, "endAt" | "returnedAt">, c: NotifContext): string {
  const hi = `Halo Kak ${c.name}`;
  switch (kind) {
    case "start": return `${hi}, sewa ${c.unit} dari Perkasa Rent sudah dimulai. Unit dikembalikan paling lambat ${when(r.endAt)}. Selamat menikmati perjalanan!`;
    case "t3h": return `${hi}, pengingat dari Perkasa Rent: sewa ${c.unit} akan berakhir 3 jam lagi (${when(r.endAt)}). Mohon siapkan pengembalian unit tepat waktu.`;
    case "t1h": return `${hi}, sewa ${c.unit} akan berakhir 1 jam lagi (${when(r.endAt)}). Mau diperpanjang? Balas pesan ini sebelum waktu habis agar admin bisa cek ketersediaan unit.`;
    case "late": return `${hi}, sewa ${c.unit} seharusnya berakhir ${when(r.endAt)} dan unit belum kami terima. Keterlambatan lebih dari ${LATE_TOLERANCE_MIN} menit dikenai denda ${Math.round(LATE_HOURLY_RATE * 100)}% tarif harian per jam (mulai ${LATE_FULL_DAY_HOURS} jam dihitung tambah 1 hari). Mohon kabari kami posisi unit dan perkiraan waktu kembali.`;
    case "thanks": return `${hi}, terima kasih sudah menyewa ${c.unit} di Perkasa Rent. Unit sudah kami terima. Sampai jumpa di sewa berikutnya!`;
  }
}

/** Pesan yang sudah jatuh tempo, belum dikirim/dilewati, dan masih relevan. */
export function dueNotifications(rentals: NotifRental[], ctx: (r: NotifRental) => NotifContext, nowLocal: string): DueNotif[] {
  const out: DueNotif[] = [];
  const now = toMs(nowLocal);
  for (const r of rentals) {
    const running = r.status === "active" || r.status === "overdue";
    const add = (kind: NotifKind, dueAt: string) => {
      if (r.notif?.[kind]) return;
      if (toMs(dueAt) > now) return;
      out.push({ rentalId: r.id, code: r.code, kind, dueAt, text: notifText(kind, r, ctx(r)) });
    };
    if (running && r.startedAt) {
      add("start", r.startedAt);
      // pengingat hanya relevan sebelum waktu selesai; setelahnya diganti pesan terlambat
      if (toMs(r.endAt) > now) { add("t3h", addMinutes(r.endAt, -180)); add("t1h", addMinutes(r.endAt, -60)); }
      // aturan Owner: pesan terlambat HANYA setelah admin menyatakan unit belum kembali
      if (r.lateConfirmed) add("late", addMinutes(r.endAt, LATE_TOLERANCE_MIN));
    }
    if ((r.status === "returned" || r.status === "completed") && r.returnedAt) add("thanks", r.returnedAt);
  }
  return out.sort((a, b) => a.dueAt.localeCompare(b.dueAt));
}

/** Sisipkan pesan yang tertunda tapi sudah tidak relevan (mis. t3h saat sewa sudah lewat) — tidak ditampilkan. */
export interface WaSender { name: string; send(phone: string, text: string): Promise<{ ok: boolean; note?: string }> }
export const waLink = (phone: string, text: string) => `https://wa.me/${phone}?text=${encodeURIComponent(text)}`;
/** Pengirim manual: membuka WhatsApp dengan pesan terisi. Pengirim API resmi nanti mengimplementasikan WaSender yang sama. */
export const manualSender: WaSender = {
  name: "manual",
  async send(phone, text) { const w = window.open(waLink(phone, text), "_blank"); return w ? { ok: true } : { ok: false, note: "Pop-up diblokir. Gunakan tombol Salin." }; },
};
