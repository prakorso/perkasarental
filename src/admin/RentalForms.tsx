import { useMemo, useState } from "react";
import { Badge, Button, Card, Check, DataTable, Field, Modal, useToast, type Tone } from "./ui";
import { vehicles } from "./mock";
import { fmtRp } from "./mock";
import { patchRental, resetRentalDemo, transition, useRentalState, type Rental } from "./rentalStore";
import { BLOCKING, MAIN_FLOW, STATUS_LABEL, TRANSITIONS, billedDays, canTransition, deliveryQuote, lateFee, needsCollateral, fromMs, type RentalStatus } from "../lib/rental";
import { Icon } from "../components/Icon";

const TONE: Partial<Record<RentalStatus, Tone>> = { new_inquiry: "blue", under_review: "amber", quoted: "gray", waiting_payment: "amber", confirmed: "green", docs_review: "amber", ready_for_handover: "blue", active: "green", overdue: "red", returned: "gray", completed: "gray", cancelled: "gray" };
const StatusBadge = ({ s }: { s: RentalStatus }) => <Badge tone={TONE[s] ?? "gray"}>{STATUS_LABEL[s]}</Badge>;
const fmtDT = (s: string) => s.replace("T", " ");
const unitName = (id: string) => vehicles.find((v) => v.id === id)?.name ?? "— Belum dipilih —";
const total = (r: Rental) => billedDays(r.startAt, r.endAt) * (r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0));

export function RentalForms() {
  const { rentals, customers } = useRentalState();
  const [openId, setOpenId] = useState<string | null>(null);
  const cust = (id: string) => customers.find((c) => c.id === id);
  const open = rentals.find((r) => r.id === openId);
  if (rentals.length === 0) return null;
  return (
    <>
      <Card title="Booking dengan form detail (prototipe, data lokal)" action={<Button variant="ghost" onClick={() => { if (window.confirm("Hapus semua data prototipe form detail di browser ini?")) resetRentalDemo(); }}>Kosongkan</Button>} flush>
        <DataTable rows={rentals} rowKey={(r) => r.id} onRowClick={(r) => setOpenId(r.id)} empty="" columns={[
          { key: "c", header: "Kode", render: (r) => <strong>{r.code}</strong> },
          { key: "n", header: "Customer", render: (r) => <><strong>{cust(r.customerId)?.name}</strong><small className="adm-sub">{cust(r.customerId)?.code} · {cust(r.customerId)?.whatsapp}</small></> },
          { key: "u", header: "Unit", render: (r) => <>{unitName(r.vehicleId)}{r.requestedVehicle && <small className="adm-sub">Diminta: {r.requestedVehicle}</small>}</> },
          { key: "j", header: "Jadwal", render: (r) => <>{fmtDT(r.startAt)}<small className="adm-sub">s/d {fmtDT(r.endAt)} · {billedDays(r.startAt, r.endAt)} hari</small></> },
          { key: "t", header: "Estimasi", align: "right", render: (r) => fmtRp(total(r) + (r.deliveryFee ?? 0)) },
          { key: "s", header: "Status", render: (r) => <StatusBadge s={r.status} /> },
          { key: "d", header: "", render: () => <Button variant="outline">Detail</Button> },
        ]} />
      </Card>
      {open && <DetailModal r={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function DetailModal({ r, onClose }: { r: Rental; onClose: () => void }) {
  const toast = useToast();
  const { rentals, customers } = useRentalState();
  const c = customers.find((x) => x.id === r.customerId);
  const [km, setKm] = useState(r.distanceKm?.toString() ?? "");
  const [retAt, setRetAt] = useState(fromMs(Date.now()));
  const dq = deliveryQuote(km === "" ? null : Number(km));
  const idx = MAIN_FLOW.indexOf(r.status);
  const daily = r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0);
  const late = r.status === "active" || r.status === "overdue" ? lateFee(r.endAt, retAt, daily) : r.returnedAt ? lateFee(r.endAt, r.returnedAt, daily) : 0;
  const go = (next: RentalStatus) => {
    const res = transition(r.id, next, next === "returned" ? retAt : undefined);
    toast(res.ok ? `Status: ${STATUS_LABEL[next]}` : res.reason);
  };
  const lock = () => {
    if (!dq.ok) return toast(dq.reason === "too_far" ? "Di atas 20 km: hitung manual di luar sistem." : "Isi jarak final dulu.");
    patchRental(r.id, { distanceKm: Number(km), deliveryFee: dq.fee, deliveryLocked: true }, `Ongkos antar dikunci: ${Number(km)} km = ${fmtRp(dq.fee)}.`);
  };
  const options = useMemo(() => TRANSITIONS[r.status].filter((s) => s !== "overdue"), [r.status]);
  return (
    <Modal title={`${r.code} · ${c?.name ?? ""}`} onClose={onClose} footer={<><span style={{ flex: 1 }} /><Button variant="outline" onClick={onClose}>Tutup</Button></>}>
      <ol className="adm-steps">
        {MAIN_FLOW.map((s, i) => <li key={s} className={r.status !== "cancelled" && i < idx ? "is-done" : i === idx ? "is-now" : ""}><span>{r.status !== "cancelled" && i < idx ? <Icon name="check" size={14} stroke={2.4} /> : i + 1}</span>{STATUS_LABEL[s]}</li>)}
      </ol>
      <p className="adm-note"><StatusBadge s={r.status} /> {c?.code} · {c?.whatsapp} · {unitName(r.vehicleId)} · {fmtDT(r.startAt)} s/d {fmtDT(r.endAt)} ({billedDays(r.startAt, r.endAt)} hari) · {fmtRp(total(r) + (r.deliveryFee ?? 0))}</p>

      {(r.docs || r.address) && (
        <div className="adm-note" style={{ flexDirection: "column", alignItems: "flex-start", gap: 4 }}>
          {r.address && <span>Alamat antar: {r.address}{r.mapLink && <> · <a className="adm-link" href={r.mapLink} target="_blank" rel="noreferrer">Buka peta</a></>}</span>}
          {r.docs && <span>Dokumen dari form: KTP ({r.docs.ktp}), KK ({r.docs.kk}), SIM ({r.docs.sim})</span>}
          {r.termsAcceptedAt && <span>Persetujuan S&amp;K dan data pribadi: {fmtDT(r.termsAcceptedAt)}</span>}
        </div>
      )}
      <div className="adm-formgrid">
        <Field label="Unit"><select value={r.vehicleId} disabled={BLOCKING.includes(r.status)} onChange={(e) => patchRental(r.id, { vehicleId: e.target.value }, "Unit diubah.")}><option value="">— Pilih unit —</option>{vehicles.filter((x) => x.status !== "Inactive").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        {r.address && (
          <Field label="Jarak final (km)" hint={`Alamat: ${r.address}`}><div style={{ display: "flex", gap: 8 }}><input type="number" min={0} step="0.1" value={km} disabled={r.deliveryLocked} onChange={(e) => setKm(e.target.value)} />{!r.deliveryLocked && <Button variant="outline" onClick={lock}>Kunci</Button>}</div></Field>
        )}
        {r.address && r.deliveryLocked && <p className="adm-margin is-good" style={{ gridColumn: "1 / -1" }}>Ongkos antar terkunci: {fmtRp(r.deliveryFee ?? 0)} ({r.distanceKm} km) <Button variant="ghost" onClick={() => patchRental(r.id, { deliveryLocked: false }, "Kunci ongkos dibuka.")}>Buka</Button></p>}
        <Check full label="Dokumen customer disetujui" hint="Placeholder: nanti diganti layar review KTP/KK/SIM (Fase 3)." checked={r.docsApproved} onChange={(v) => patchRental(r.id, { docsApproved: v }, v ? "Dokumen ditandai disetujui." : "Persetujuan dokumen dicabut.")} />
        {needsCollateral(r.startAt, r.endAt) && <Check full label="Jaminan motor dicatat" hint="Sewa lebih dari 3 hari. Placeholder: nanti diganti form jaminan (Fase 5)." checked={r.collateralRecorded} onChange={(v) => patchRental(r.id, { collateralRecorded: v }, v ? "Jaminan motor dicatat." : "Catatan jaminan dicabut.")} />}
        {(r.status === "active" || r.status === "overdue") && (
          <Field label="Waktu unit kembali" hint="Waktu sebenarnya unit kembali. Denda dihitung dari waktu ini."><input type="datetime-local" value={retAt} onChange={(e) => setRetAt(e.target.value)} /></Field>
        )}
        {(r.status === "active" || r.status === "overdue" || r.returnedAt) && <p className={`adm-margin ${late > 0 ? "is-bad" : "is-good"}`} style={{ gridColumn: "1 / -1" }}>{late > 0 ? `Denda keterlambatan: ${fmtRp(late)}` : "Tidak ada denda."}</p>}
      </div>

      <div style={{ display: "flex", gap: 8, flexWrap: "wrap", margin: "8px 0 14px" }}>
        {options.map((s) => {
          const ok = canTransition(r, s, rentals, s === "returned" ? retAt : undefined);
          return <Button key={s} variant={s === "cancelled" ? "ghost" : "primary"} onClick={() => go(s)} title={ok.ok ? "" : ok.reason}>{s === "cancelled" ? "Batalkan" : s === "active" ? "Submit: mulai sewa" : s === "returned" ? "Submit: unit kembali" : `→ ${STATUS_LABEL[s]}`}</Button>;
        })}
      </div>
      <ul className="adm-timeline">{[...r.events].reverse().map((e, i) => <li key={i}><time>{fmtDT(e.at)}</time>{e.text}</li>)}</ul>
    </Modal>
  );
}

