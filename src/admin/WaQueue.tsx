import { useEffect, useState } from "react";
import { Button, Card, useToast } from "./ui";
import { confirmLate, markNotif, useRentalState } from "./rentalStore";
import { NOTIF_LABEL, dueNotifications, manualSender, type NotifRental } from "../lib/notify";
import { LATE_TOLERANCE_MIN, addMinutes, fromMs, toMs } from "../lib/rental";
import { fmtDT, unitName } from "./RentalForms";

/** Antrian pesan WhatsApp yang sudah waktunya dikirim. Manual: admin klik "Kirim" -> WhatsApp terbuka dengan pesan terisi. */
export function WaQueue() {
  const toast = useToast();
  const { rentals, customers } = useRentalState();
  const [now, setNow] = useState(fromMs(Date.now()));
  useEffect(() => { const t = setInterval(() => setNow(fromMs(Date.now())), 30000); return () => clearInterval(t); }, []);
  const cust = (id: string) => customers.find((c) => c.id === id);
  const items = dueNotifications(rentals as NotifRental[], (r) => { const x = rentals.find((q) => q.id === r.id)!; return { name: cust(x.customerId)?.name ?? "", unit: unitName(x) }; }, now);
  // unit melewati jam selesai + toleransi, admin belum menyatakan "belum kembali"
  const check = rentals.filter((r) => (r.status === "active" || r.status === "overdue") && !r.lateConfirmed && toMs(addMinutes(r.endAt, LATE_TOLERANCE_MIN)) <= toMs(now));
  if (!items.length && !check.length) return null;

  async function send(i: (typeof items)[number]) {
    const r = rentals.find((x) => x.id === i.rentalId)!; const c = cust(r.customerId);
    if (!c) return;
    const res = await manualSender.send(c.whatsapp, i.text);
    if (res.ok) markNotif(i.rentalId, i.kind, "sent"); else toast(res.note ?? "Gagal membuka WhatsApp.");
  }
  async function copy(t: string) { try { await navigator.clipboard.writeText(t); toast("Pesan disalin."); } catch { toast("Gagal menyalin."); } }

  return (
    <Card title={`Antrian WhatsApp (${items.length + check.length})`} className="adm-waq">
      <ul className="adm-waq__list">
        {check.map((r) => (
          <li key={`chk-${r.id}`} className="is-alert">
            <div><strong>{r.code} · {cust(r.customerId)?.name}</strong> · {unitName(r)}<br /><span className="adm-sub">Seharusnya kembali {fmtDT(r.endAt)}. Unit belum dikembalikan?</span></div>
            <div className="adm-inline"><Button variant="outline" onClick={() => confirmLate(r.id)}>Belum kembali, kirim pesan terlambat</Button></div>
          </li>
        ))}
        {items.map((i) => {
          const r = rentals.find((x) => x.id === i.rentalId)!;
          return (
            <li key={`${i.rentalId}-${i.kind}`}>
              <div><strong>{i.code} · {cust(r.customerId)?.name}</strong> · {NOTIF_LABEL[i.kind]}<br /><span className="adm-sub">{i.text}</span></div>
              <div className="adm-inline">
                <Button onClick={() => send(i)}>Kirim lewat WhatsApp</Button>
                <Button variant="outline" onClick={() => copy(i.text)}>Salin</Button>
                <Button variant="ghost" onClick={() => markNotif(i.rentalId, i.kind, "skipped")}>Lewati</Button>
              </div>
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
