import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Check, Field, Info, Modal, useToast, type Tone } from "./ui";
import { vehicles } from "./mock";
import { fmtRp } from "./mock";
import { patchRental, transition, useRentalState, type Rental } from "./rentalStore";
import { BLOCKING, MAIN_FLOW, STATUS_LABEL, TRANSITIONS, billedDays, canTransition, deliveryQuote, lateFee, needsCollateral, fromMs, type RentalStatus } from "../lib/rental";
import { Icon } from "../components/Icon";
import { getDoc } from "../lib/docStore";

const TONE: Partial<Record<RentalStatus, Tone>> = { new_inquiry: "blue", under_review: "amber", quoted: "gray", waiting_payment: "amber", confirmed: "green", docs_review: "amber", ready_for_handover: "blue", active: "green", overdue: "red", returned: "gray", completed: "gray", cancelled: "gray" };
export const StatusBadge = ({ s }: { s: RentalStatus }) => <Badge tone={TONE[s] ?? "gray"}>{STATUS_LABEL[s]}</Badge>;
export const fmtDT = (s: string) => s.replace("T", " ");
export const unitName = (id: string) => vehicles.find((v) => v.id === id)?.name ?? "— Belum dipilih —";
export const rentalTotal = (r: Rental) => billedDays(r.startAt, r.endAt) * (r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0));

/** Salin pesan WA berisi link form detail (terisi otomatis dari permintaan). Mengembalikan teks notifikasi. */
export const detailLink = (r: Rental): string => `${location.origin}/form-sewa?ref=${r.code}`;
export async function copyDetailLink(r: Rental, name: string, mode: "link" | "pesan" = "pesan"): Promise<string> {
  const u = detailLink(r);
  if (mode === "link") { try { await navigator.clipboard.writeText(u); return "Link form disalin (hanya link)."; } catch { return u; } }
  const m = `Halo Kak ${name}, terima kasih sudah menghubungi Perkasa Rent. Silakan lengkapi form booking berikut (alamat antar dan upload KTP, KK, SIM): ${u}`;
  try { await navigator.clipboard.writeText(m); return "Pesan WA dengan link form detail disalin."; } catch { return u; }
}

export function RentalDetailModal({ r, onClose }: { r: Rental; onClose: () => void }) {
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
      <p className="adm-note"><StatusBadge s={r.status} /> {c?.code} · {c?.whatsapp} · {unitName(r.vehicleId)} · {fmtDT(r.startAt)} s/d {fmtDT(r.endAt)} ({billedDays(r.startAt, r.endAt)} hari) · {fmtRp(rentalTotal(r) + (r.deliveryFee ?? 0))}</p>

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
        {r.docs ? <DocsReview r={r} name={c?.name ?? ""} /> : <Check full label="Dokumen customer disetujui" hint="Booking tanpa form detail (input manual)." checked={r.docsApproved} onChange={(v) => patchRental(r.id, { docsApproved: v }, v ? "Dokumen ditandai disetujui." : "Persetujuan dokumen dicabut.")} />}
        {r.status === "ready_for_handover" && <Check full label="Verifikasi serah-terima selesai" hint="Wajah customer cocok dengan KTP asli, dan KTP/SIM asli sudah diperiksa langsung." checked={!!r.handoverVerified} onChange={(v) => patchRental(r.id, { handoverVerified: v }, v ? "Verifikasi serah-terima dicentang." : "Verifikasi serah-terima dicabut.")} />}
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
      {!r.docs && r.status !== "cancelled" && r.status !== "completed" && (
        <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
          <Button variant="outline" onClick={async () => toast(await copyDetailLink(r, c?.name ?? "", "link"))}>Salin link</Button>
          <Button variant="outline" onClick={async () => toast(await copyDetailLink(r, c?.name ?? "", "pesan"))}>Salin pesan WA</Button>
          <Button variant="outline" onClick={() => window.open(detailLink(r), "_blank")}>Buka form</Button>
        </div>
      )}
      <ul className="adm-timeline">{[...r.events].reverse().map((e, i) => <li key={i}><time>{fmtDT(e.at)}</time>{e.text}</li>)}</ul>
    </Modal>
  );
}


const DOC_LABEL = { ktp: "KTP", kk: "Kartu Keluarga", sim: "SIM" } as const;
type DocKind = keyof typeof DOC_LABEL;

/** Review dokumen: lihat KTP/KK/SIM, tandai sesuai/tidak sesuai, minta unggah ulang dengan alasan. */
function DocsReview({ r, name }: { r: Rental; name: string }) {
  const toast = useToast();
  const [urls, setUrls] = useState<Partial<Record<DocKind, { url: string; pdf: boolean }>>>({});
  const [reason, setReason] = useState("");
  const review = r.docReview ?? { ktp: "pending", kk: "pending", sim: "pending" };
  useEffect(() => {
    let live = true; const made: string[] = [];
    (Object.keys(DOC_LABEL) as DocKind[]).forEach(async (k) => {
      const b = await getDoc(r.code, k);
      if (b && live) { const url = URL.createObjectURL(b); made.push(url); setUrls((p) => ({ ...p, [k]: { url, pdf: b.type === "application/pdf" } })); }
    });
    return () => { live = false; made.forEach((u) => URL.revokeObjectURL(u)); };
  }, [r.code, r.docs]);
  const mark = (k: DocKind, v: "ok" | "rejected" | "pending") => {
    const next = { ...review, [k]: v };
    const all = (Object.keys(DOC_LABEL) as DocKind[]).every((x) => next[x] === "ok");
    patchRental(r.id, { docReview: next, docsApproved: all }, `${DOC_LABEL[k]} ditandai ${v === "ok" ? "sesuai" : v === "rejected" ? "tidak sesuai" : "belum diperiksa"}${all ? ". Semua dokumen disetujui." : "."}`);
  };
  const anyRejected = (Object.keys(DOC_LABEL) as DocKind[]).some((k) => review[k] === "rejected");
  const askAgain = async () => {
    if (reason.trim().length < 3) return toast("Tulis alasan singkat agar customer tahu apa yang diperbaiki.");
    patchRental(r.id, { docRejectReason: reason.trim(), docsApproved: false }, `Dokumen diminta diunggah ulang: ${reason.trim()}`);
    const msg = `Halo Kak ${name}, dokumen bookingmu perlu diperbaiki: ${reason.trim()}. Silakan unggah ulang lewat link ini: ${detailLink(r)}`;
    try { await navigator.clipboard.writeText(msg); toast("Pesan WA minta unggah ulang disalin."); } catch { toast(detailLink(r)); }
    setReason("");
  };
  return (
    <div style={{ gridColumn: "1 / -1" }} className="adm-docs">
      <p className="adm-sub" style={{ margin: "0 0 8px" }}>Dokumen customer <Info text="Cek: nama sesuai, foto jelas dan tidak terpotong, SIM masih berlaku, KK memuat nama customer." />{r.docRejectReason && <> · <strong className="is-red">Menunggu unggah ulang</strong></>}</p>
      <div className="adm-docs__grid">
        {(Object.keys(DOC_LABEL) as DocKind[]).map((k) => (
          <div key={k} className="adm-docs__item">
            <strong>{DOC_LABEL[k]}</strong>
            {urls[k] ? (urls[k]!.pdf ? <a className="adm-link" href={urls[k]!.url} target="_blank" rel="noreferrer">Buka PDF</a> : <a href={urls[k]!.url} target="_blank" rel="noreferrer"><img src={urls[k]!.url} alt={`Pratinjau ${DOC_LABEL[k]}`} /></a>) : <small className="adm-sub">{r.docs?.[k]} (pratinjau tidak tersedia)</small>}
            <div className="adm-docs__act">
              <Button variant={review[k] === "ok" ? "primary" : "outline"} onClick={() => mark(k, review[k] === "ok" ? "pending" : "ok")}>Sesuai</Button>
              <Button variant={review[k] === "rejected" ? "danger" : "outline"} onClick={() => mark(k, review[k] === "rejected" ? "pending" : "rejected")}>Tidak sesuai</Button>
            </div>
          </div>
        ))}
      </div>
      {anyRejected && (
        <div className="adm-docs__ask"><input placeholder="Alasan, mis. foto KTP buram" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={200} /><Button onClick={askAgain}>Minta unggah ulang</Button></div>
      )}
      {r.docsApproved && <p className="adm-margin is-good">Semua dokumen disetujui.</p>}
    </div>
  );
}
