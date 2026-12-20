import { useMemo, useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, Check, DataTable, Field, Info, Modal, useToast, type Tone } from "../ui";
import { vehicles } from "../mock";
import { fmtRp } from "../mock";
import { createRental, findCustomerByPhone, patchRental, resetRentalDemo, transition, useRentalState, type Rental } from "../rentalStore";
import { BLOCKING, MAIN_FLOW, STATUS_LABEL, TRANSITIONS, billedDays, canTransition, deliveryQuote, isLocalDateTime, lateFee, needsCollateral, fromMs, type RentalStatus } from "../../lib/rental";
import { Icon } from "../../components/Icon";
import { vehicles as catalogDemo } from "../../data/vehicles";
import { backendConfigured } from "../supabase";

const TONE: Partial<Record<RentalStatus, Tone>> = { new_inquiry: "blue", under_review: "amber", quoted: "gray", waiting_payment: "amber", confirmed: "green", docs_review: "amber", ready_for_handover: "blue", active: "green", overdue: "red", returned: "gray", completed: "gray", cancelled: "gray" };
const StatusBadge = ({ s }: { s: RentalStatus }) => <Badge tone={TONE[s] ?? "gray"}>{STATUS_LABEL[s]}</Badge>;
const fmtDT = (s: string) => s.replace("T", " ");
const unitName = (id: string) => vehicles.find((v) => v.id === id)?.name ?? "— Belum dipilih —";
const total = (r: Rental) => billedDays(r.startAt, r.endAt) * (r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0));

export function RentalFlow() {
  const { rentals, customers } = useRentalState();
  const [create, setCreate] = useState(false);
  const [link, setLink] = useState(false);
  const [openId, setOpenId] = useState<string | null>(null);
  const cust = (id: string) => customers.find((c) => c.id === id);
  const open = rentals.find((r) => r.id === openId);
  return (
    <>
      <PageHeader title="Booking WhatsApp" subtitle="Prototipe alur v2. Customer mengisi form sendiri; data tersimpan di browser ini saja."
        actions={<><Button variant="ghost" onClick={() => { if (window.confirm("Hapus semua data prototipe di browser ini?")) resetRentalDemo(); }}>Kosongkan</Button><Button variant="outline" onClick={() => setCreate(true)}>Input manual</Button><Button icon="plus" onClick={() => setLink(true)}>Buat link form</Button></>} />
      <Card flush>
        <DataTable rows={rentals} rowKey={(r) => r.id} onRowClick={(r) => setOpenId(r.id)} empty="Belum ada booking. Klik “Buat link form”, kirim ke customer, atau buka pratinjau form." columns={[
          { key: "c", header: "Kode", render: (r) => <strong>{r.code}</strong> },
          { key: "n", header: "Customer", render: (r) => <><strong>{cust(r.customerId)?.name}</strong><small className="adm-sub">{cust(r.customerId)?.code} · {cust(r.customerId)?.whatsapp}</small></> },
          { key: "u", header: "Unit", render: (r) => <>{unitName(r.vehicleId)}{r.requestedVehicle && <small className="adm-sub">Diminta: {r.requestedVehicle}</small>}</> },
          { key: "src", header: "Sumber", render: (r) => (r.source === "form" ? <Badge tone="blue">Form customer</Badge> : "Input admin") },
          { key: "j", header: "Jadwal", render: (r) => <>{fmtDT(r.startAt)}<small className="adm-sub">s/d {fmtDT(r.endAt)} · {billedDays(r.startAt, r.endAt)} hari</small></> },
          { key: "t", header: "Estimasi", align: "right", render: (r) => fmtRp(total(r) + (r.deliveryFee ?? 0)) },
          { key: "s", header: "Status", render: (r) => <StatusBadge s={r.status} /> },
        ]} />
      </Card>
      {link && <LinkModal onClose={() => setLink(false)} />}
      {create && <CreateModal onClose={() => setCreate(false)} onCreated={(id) => { setCreate(false); setOpenId(id); }} />}
      {open && <DetailModal r={open} onClose={() => setOpenId(null)} />}
    </>
  );
}

function CreateModal({ onClose, onCreated }: { onClose: () => void; onCreated: (id: string) => void }) {
  const toast = useToast();
  const now = fromMs(Date.now());
  const [f, setF] = useState({ name: "", wa: "", vehicleId: "", service: "self_drive" as Rental["service"], startAt: now.slice(0, 11) + "09:00", endAt: "", address: "", km: "", notes: "" });
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => setF((p) => ({ ...p, [k]: v }));
  const known = f.wa ? findCustomerByPhone(f.wa) : undefined;
  const v = vehicles.find((x) => x.id === f.vehicleId);
  const days = billedDays(f.startAt, f.endAt);
  const km = f.km === "" ? null : Number(f.km);
  const dq = f.address ? deliveryQuote(km) : null;
  const rent = v ? days * (v.price + (f.service === "with_driver" ? v.driverPrice : 0)) : 0;
  function save() {
    if (!isLocalDateTime(f.startAt) || !isLocalDateTime(f.endAt)) return toast("Isi jam mulai dan jam selesai.");
    if (dq && !dq.ok && dq.reason === "too_far") return toast("Di atas 20 km: tidak bisa lewat sistem, hitung manual.");
    const res = createRental({ name: f.name, whatsapp: f.wa, vehicleId: f.vehicleId, service: f.service, startAt: f.startAt, endAt: f.endAt, dailyRate: v?.price ?? 0, driverRate: v?.driverPrice ?? 0, address: f.address, distanceKm: km, notes: f.notes });
    if (!res.ok) return toast(res.reason);
    toast(res.isNew ? `Customer baru: ${res.customer.code}` : `Customer lama: ${res.customer.code}`); onCreated(res.rental.id);
  }
  return (
    <Modal title="Input manual (darurat)" onClose={onClose} footer={<><span style={{ flex: 1 }} /><Button variant="outline" onClick={onClose}>Batal</Button><Button onClick={save}>Simpan</Button></>}>
      <div className="adm-formgrid">
        <Field label="Nama customer"><input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={100} /></Field>
        <Field label="WhatsApp" hint="Nomor yang sama dikenali sebagai customer lama (kode tetap)."><input value={f.wa} onChange={(e) => set("wa", e.target.value)} inputMode="tel" /></Field>
        {known && <p className="adm-margin is-good" style={{ gridColumn: "1 / -1" }}>Customer lama: {known.code} · {known.name}</p>}
        <Field label="Unit"><select value={f.vehicleId} onChange={(e) => set("vehicleId", e.target.value)}><option value="">— Pilih unit —</option>{vehicles.filter((x) => x.status !== "Inactive").map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>
        <Field label="Layanan"><select value={f.service} onChange={(e) => set("service", e.target.value as Rental["service"])}><option value="self_drive">Self-drive</option><option value="with_driver">Dengan sopir</option></select></Field>
        <Field label="Mulai (tanggal & jam)"><input type="datetime-local" value={f.startAt} onChange={(e) => set("startAt", e.target.value)} /></Field>
        <Field label="Selesai (tanggal & jam)" hint="Dihitung per 24 jam sejak jam mulai."><input type="datetime-local" value={f.endAt} min={f.startAt} onChange={(e) => set("endAt", e.target.value)} /></Field>
        <Field label="Alamat antar" full hint="Unit selalu diantar ke alamat customer."><input value={f.address} onChange={(e) => set("address", e.target.value)} maxLength={300} /></Field>
        {f.address && (
          <Field label="Estimasi jarak (km)" hint="Estimasi. Admin mengunci jarak final saat review."><input type="number" min={0} step="0.1" value={f.km} onChange={(e) => set("km", e.target.value)} /></Field>
        )}
        {dq && (dq.ok
          ? <p className="adm-margin is-good" style={{ gridColumn: "span 1" }}>Estimasi ongkos antar: {dq.fee === 0 ? "gratis" : fmtRp(dq.fee)}</p>
          : <p className={`adm-margin ${dq.reason === "too_far" ? "is-bad" : ""}`}>{dq.reason === "too_far" ? "Di atas 20 km: ditolak, hitung manual." : "Isi jarak untuk melihat ongkos."}</p>)}
        <Field label="Catatan" full><textarea rows={2} value={f.notes} onChange={(e) => set("notes", e.target.value)} maxLength={500} /></Field>
        {days > 0 && v && <p className="adm-note" style={{ gridColumn: "1 / -1" }}><strong>{days} hari</strong> × {fmtRp(v.price + (f.service === "with_driver" ? v.driverPrice : 0))} = <strong>{fmtRp(rent)}</strong>{dq?.ok && dq.fee > 0 ? ` + ongkos antar ${fmtRp(dq.fee)}` : ""}{needsCollateral(f.startAt, f.endAt) && <>&nbsp;<Info text="Sewa lebih dari 3 hari: wajib jaminan 1 unit motor." /></>}</p>}
      </div>
    </Modal>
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

function LinkModal({ onClose }: { onClose: () => void }) {
  const toast = useToast();
  const [unit, setUnit] = useState(""); const [start, setStart] = useState(""); const [end, setEnd] = useState("");
  const base = `${location.origin}/form-sewa`;
  const qs = new URLSearchParams(); if (unit) qs.set("unit", unit); if (start) qs.set("mulai", start); if (end) qs.set("selesai", end);
  const url = qs.toString() ? `${base}?${qs}` : base;
  const msg = `Halo Kak, terima kasih sudah menghubungi Perkasa Rent. Silakan isi form booking berikut ya, termasuk upload KTP, KK, dan SIM: ${url}`;
  const copy = async (t: string) => { try { await navigator.clipboard.writeText(t); toast("Disalin."); } catch { toast("Gagal menyalin. Salin manual."); } };
  return (
    <Modal title="Link form untuk customer" onClose={onClose} footer={<><span style={{ flex: 1 }} /><Button variant="outline" onClick={onClose}>Tutup</Button></>}>
      <div className="adm-formgrid">
        {!backendConfigured && <Field label="Unit (opsional)" hint="Isi bila customer sudah memilih unit di chat."><select value={unit} onChange={(e) => setUnit(e.target.value)}><option value="">— Customer memilih sendiri —</option>{catalogDemo.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select></Field>}
        <Field label="Mulai (opsional)"><input type="datetime-local" value={start} onChange={(e) => setStart(e.target.value)} /></Field>
        <Field label="Selesai (opsional)"><input type="datetime-local" value={end} onChange={(e) => setEnd(e.target.value)} /></Field>
        <Field label="Link" full hint="Prototipe: link biasa. Versi final memakai link unik sekali pakai yang kedaluwarsa."><input readOnly value={url} onFocus={(e) => e.currentTarget.select()} /></Field>
      </div>
      <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
        <Button onClick={() => copy(msg)}>Salin pesan WA</Button>
        <Button variant="outline" onClick={() => copy(url)}>Salin link</Button>
        <Button variant="outline" onClick={() => window.open(url, "_blank")}>Buka pratinjau form</Button>
      </div>
    </Modal>
  );
}
