import { CollateralForm } from "./Collateral";
import { AgreementModal } from "./Agreement";
import { useEffect, useMemo, useState } from "react";
import { Badge, Button, Check, Field, Info, Modal, useToast, type Tone } from "./ui";
import { vehicles } from "./mock";
import { catalog } from "../lib/catalog";
import { fmtRp } from "./mock";
import { asLike, correctReturn, patchRental, transition, useRentalState, type Rental } from "./rentalStore";
import { BLOCKING, MAIN_FLOW, STATUS_LABEL, TRANSITIONS, billedDays, canTransition, deliveryQuote, lateFee, needsCollateral, addMinutes, returnAlert, fromMs, type RentalStatus } from "../lib/rental";
import { Icon } from "../components/Icon";
import { getDoc } from "../lib/docStore";
import { flowDb } from "../lib/api";
import { signedDocUrl } from "./docAccess";

const TONE: Partial<Record<RentalStatus, Tone>> = { new_inquiry: "blue", under_review: "amber", quoted: "gray", waiting_payment: "amber", confirmed: "green", docs_review: "amber", ready_for_handover: "blue", active: "green", overdue: "red", returned: "gray", completed: "gray", cancelled: "gray" };
export const StatusBadge = ({ s }: { s: RentalStatus }) => <Badge tone={TONE[s] ?? "gray"}>{STATUS_LABEL[s]}</Badge>;
export const fmtDT = (s: string) => s.replace("T", " ");
export const unitName = (r: Rental): string => r.vehicleName || vehicles.find((v) => v.id === r.vehicleId)?.name || "— Belum dipilih —";
export const rentalTotal = (r: Rental) => billedDays(r.startAt, r.endAt) * (r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0));

/** Salin pesan WA berisi link form detail (terisi otomatis dari permintaan). Mengembalikan teks notifikasi. */
export const detailLink = (r: Rental): string => `${location.origin}/form-sewa?ref=${flowDb && r.formToken ? r.formToken : r.code}`;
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
  const [changeUnit, setChangeUnit] = useState(false);
  const [showAgr, setShowAgr] = useState(false);
  const dq = deliveryQuote(km === "" ? null : Number(km));
  const idx = MAIN_FLOW.indexOf(r.status);
  const daily = r.dailyRate + (r.service === "with_driver" ? r.driverRate : 0);
  const late = r.status === "active" || r.status === "overdue" ? lateFee(r.endAt, retAt, daily) : r.returnedAt ? (r.lateFeeAmount ?? lateFee(r.endAt, r.returnedAt, daily)) : 0;
  const alert = returnAlert(r, fromMs(Date.now()));
  const [corrAt, setCorrAt] = useState(r.returnedAt ?? ""); const [corrWhy, setCorrWhy] = useState(""); const [corrOpen, setCorrOpen] = useState(false);
  const [confirmStart, setConfirmStart] = useState(false);
  const go = (next: RentalStatus) => {
    if (next === "active" && !confirmStart) { const ok = canTransition(asLike(r), next, rentals.map(asLike)); if (!ok.ok) return toast(ok.reason); setConfirmStart(true); return; }
    const res = transition(r.id, next, next === "returned" ? retAt : undefined);
    toast(res.ok ? `Status: ${STATUS_LABEL[next]}` : res.reason);
  };
  const lock = () => {
    if (!dq.ok) return toast(dq.reason === "too_far" ? "Di atas 20 km: hitung manual di luar sistem." : "Isi jarak final dulu.");
    patchRental(r.id, { distanceKm: Number(km), deliveryFee: dq.fee, deliveryLocked: true }, `Ongkos antar dikunci: ${Number(km)} km = ${fmtRp(dq.fee)}.`);
  };
  const options = useMemo(() => TRANSITIONS[r.status].filter((s) => s !== "overdue"), [r.status]);
  const days = billedDays(r.startAt, r.endAt);
  const rent = rentalTotal(r);
  const collateral = needsCollateral(r.startAt, r.endAt);
  const running = r.status === "active" || r.status === "overdue";
  const open = r.status !== "cancelled" && r.status !== "completed";
  const ready: [string, boolean][] = [
    ["Dokumen disetujui", r.docsApproved],
    ...(r.address ? [["Jarak dan ongkos antar terkunci", r.deliveryLocked] as [string, boolean]] : []),
    ...(collateral ? [["Jaminan motor dicatat (sewa lebih dari 3 hari)", r.collateralRecorded] as [string, boolean]] : []),
    ["Verifikasi serah-terima (wajah cocok KTP asli, dokumen asli)", !!r.handoverVerified],
    ["Surat pernyataan ditandatangani customer", !!r.agreement],
  ];
  return (
    <Modal wide title={`${r.code} · ${c?.name ?? ""}`} onClose={onClose} footer={
      <>
        <div className="adm-inline">
          {options.map((s) => {
            const ok = canTransition(asLike(r), s, rentals.map(asLike), s === "returned" ? retAt : undefined);
            return <Button key={s} variant={s === "cancelled" ? "ghost" : "primary"} onClick={() => go(s)} title={ok.ok ? "" : ok.reason}>{s === "cancelled" ? "Batalkan" : s === "active" ? "Submit: mulai sewa" : s === "returned" ? "Submit: unit kembali" : `→ ${STATUS_LABEL[s]}`}</Button>;
          })}
        </div>
        <Button variant="outline" onClick={onClose}>Tutup</Button>
      </>}>
      <ol className="adm-steps">
        {MAIN_FLOW.map((s, i) => <li key={s} className={r.status !== "cancelled" && i < idx ? "is-done" : i === idx ? "is-now" : ""}><span>{r.status !== "cancelled" && i < idx ? <Icon name="check" size={14} stroke={2.4} /> : i + 1}</span>{STATUS_LABEL[s]}</li>)}
      </ol>

      <dl className="adm-sum">
        <div><dt>Customer</dt><dd>{c?.name} · {c?.code}</dd></div>
        <div><dt>WhatsApp</dt><dd><a className="adm-link" href={`https://wa.me/${c?.whatsapp}`} target="_blank" rel="noreferrer">{c?.whatsapp}</a></dd></div>
        <div><dt>Unit</dt><dd>{unitName(r)} {open && !BLOCKING.includes(r.status) && <Button variant="ghost" onClick={() => setChangeUnit((x) => !x)}>{changeUnit ? "Batal" : "Ganti"}</Button>}
          {changeUnit && <select aria-label="Ganti unit" value={r.vehicleId} onChange={(e) => { const v = catalog.vehicles.find((x) => x.id === e.target.value); patchRental(r.id, { vehicleId: e.target.value, vehicleName: v?.name, dailyRate: v?.pricePerDay ?? r.dailyRate, driverRate: v?.driverPerDay ?? r.driverRate }, `Unit diganti ke ${v?.name}.`); setChangeUnit(false); }}>{catalog.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select>}</dd></div>
        <div><dt>Layanan</dt><dd>{r.service === "with_driver" ? "Dengan sopir" : "Self-drive"}</dd></div>
        <div><dt>Jadwal</dt><dd>{fmtDT(r.startAt)} → {fmtDT(r.endAt)} ({days} hari)</dd></div>
        <div><dt>Estimasi biaya</dt><dd>{fmtRp(rent)}{r.deliveryFee ? ` + ongkos antar ${fmtRp(r.deliveryFee)}` : ""} = <strong>{fmtRp(rent + (r.deliveryFee ?? 0))}</strong> <small className="adm-sub">Bayar saat serah-terima</small></dd></div>
        {r.termsAcceptedAt && <div className="adm-sum--full"><dt>Persetujuan</dt><dd>S&amp;K dan data pribadi disetujui {fmtDT(r.termsAcceptedAt)}</dd></div>}
      </dl>

      {r.address && (
        <section className="adm-sec">
          <h3>Pengantaran</h3>
          <p style={{ margin: "0 0 10px", fontSize: ".88rem" }}>{r.address}{r.mapLink && <> · <a className="adm-link" href={r.mapLink} target="_blank" rel="noreferrer">Buka peta</a></>}</p>
          {r.deliveryLocked ? (
            <p className="adm-margin is-good" style={{ margin: 0 }}>Terkunci: {r.distanceKm} km → ongkos {r.deliveryFee ? fmtRp(r.deliveryFee) : "gratis"} <Button variant="ghost" onClick={() => patchRental(r.id, { deliveryLocked: false }, "Kunci ongkos dibuka.")}>Buka kunci</Button></p>
          ) : (
            <div className="adm-inline"><label>Jarak final (km) <Info text="Cek jarak dari lokasi unit ke alamat di peta. Di atas 20 km dihitung manual." /></label><input type="number" min={0} step="0.1" value={km} onChange={(e) => setKm(e.target.value)} aria-label="Jarak final km" /><Button variant="outline" onClick={lock}>Kunci</Button>{dq.ok && km !== "" && <span className="adm-sub">Ongkos: {dq.fee ? fmtRp(dq.fee) : "gratis"}</span>}</div>
          )}
        </section>
      )}

      <section className="adm-sec"><h3>Dokumen</h3>
        {r.docs ? <DocsReview r={r} name={c?.name ?? ""} /> : <Check label="Dokumen customer disetujui" hint="Booking tanpa form detail." checked={r.docsApproved} onChange={(v) => patchRental(r.id, { docsApproved: v }, v ? "Dokumen ditandai disetujui." : "Persetujuan dokumen dicabut.")} />}
        {!r.docs && open && (
          <div className="adm-inline">
            <Button variant="outline" onClick={async () => toast(await copyDetailLink(r, c?.name ?? "", "link"))}>Salin link</Button>
            <Button variant="outline" onClick={async () => toast(await copyDetailLink(r, c?.name ?? "", "pesan"))}>Salin pesan WA</Button>
            <Button variant="outline" onClick={() => window.open(detailLink(r), "_blank")}>Buka form</Button>
          </div>
        )}
      </section>

      {open && !running && !r.startedAt && (
        <section className="adm-sec"><h3>Syarat sebelum serah-terima</h3>
          <ul className="adm-ready">{ready.map(([t, ok]) => <li key={t} className={ok ? "is-ok" : ""}><span className="dot">✓</span>{t}</li>)}</ul>
          <div style={{ marginTop: 10 }}>
            {r.status === "ready_for_handover" && <Check label="Verifikasi serah-terima selesai" hint="Wajah customer cocok dengan KTP asli, dan KTP/SIM asli diperiksa langsung." checked={!!r.handoverVerified} onChange={(v) => patchRental(r.id, { handoverVerified: v }, v ? "Verifikasi serah-terima dicentang." : "Verifikasi serah-terima dicabut.")} />}
          </div>
          {collateral && <CollateralForm r={r} />}
          {(r.status === "ready_for_handover" || r.agreement) && (
            <div style={{ marginTop: 10 }}><Button variant={r.agreement ? "outline" : "primary"} onClick={() => setShowAgr(true)}>{r.agreement ? "Lihat surat pernyataan" : "Buka surat pernyataan & tanda tangan"}</Button></div>
          )}
        </section>
      )}
      {confirmStart && (() => {
        const now = fromMs(Date.now()); const dur = Math.round((Date.parse(r.endAt + ":00+07:00") - Date.parse(r.startAt + ":00+07:00")) / 60000);
        return (
          <Modal title="Mulai sewa sekarang?" onClose={() => setConfirmStart(false)} footer={<><Button onClick={() => { setConfirmStart(false); const res = transition(r.id, "active"); toast(res.ok ? "Sewa dimulai." : res.reason); }}>Ya, mulai sewa</Button><Button variant="outline" onClick={() => setConfirmStart(false)}>Batal</Button></>}>
            <dl className="adm-sum">
              <div><dt>Unit</dt><dd>{unitName(r)}</dd></div>
              <div><dt>Customer</dt><dd>{c?.name}</dd></div>
              <div><dt>Mulai (dicatat sekarang)</dt><dd><strong>{fmtDT(now)}</strong></dd></div>
              <div><dt>Selesai</dt><dd><strong>{fmtDT(addMinutes(now, dur))}</strong> ({days} hari)</dd></div>
              {r.collateral && <div><dt>Jaminan</dt><dd>{r.collateral.model} · {r.collateral.plate}</dd></div>}
              <div className="adm-sum--full"><dt>Total dibayar saat serah-terima</dt><dd><strong>{fmtRp(rent + (r.deliveryFee ?? 0))}</strong></dd></div>
            </dl>
            <p className="adm-sub">Jam mulai & selesai dihitung dari saat tombol ini ditekan, bukan dari jadwal permintaan. Pembayaran diterima langsung oleh admin.</p>
          </Modal>
        );
      })()}
      {showAgr && <AgreementModal r={r} c={c} onClose={() => setShowAgr(false)} />}

      {(running || r.returnedAt) && (
        <section className="adm-sec"><h3>Pengembalian</h3>
          {running && alert !== "none" && <p className={`adm-margin ${alert === "owner" ? "is-bad" : ""}`}>{alert === "owner" ? "ESKALASI: lebih dari 60 menit lewat jam selesai tanpa tindakan." : "Sudah lewat jam selesai + toleransi 30 menit."} Jika unit sudah kembali, isi waktu sebenarnya di bawah, bukan waktu sekarang.</p>}
          {running && <Field label="Waktu unit kembali" hint="Waktu sebenarnya unit kembali. Jika admin terlambat mencatat, isi waktu yang benar: denda dihitung dari waktu ini."><input type="datetime-local" value={retAt} max={fromMs(Date.now() + 5 * 60000)} onChange={(e) => setRetAt(e.target.value)} /></Field>}
          {r.returnedAt && !running && <p className="adm-sub" style={{ margin: "0 0 6px" }}>Unit kembali {fmtDT(r.returnedAt)}.</p>}
          {r.collateral && <CollateralForm r={r} />}
          {r.collateral && !r.collateral.returnedAt && (running || r.status === "returned") && <Check label="Jaminan motor sudah dikembalikan ke customer" onChange={(v) => v && patchRental(r.id, { collateral: { ...r.collateral!, returnedAt: fromMs(Date.now()) } }, "Jaminan motor dikembalikan ke customer.")} checked={false} />}
          <p className={`adm-margin ${late > 0 ? "is-bad" : "is-good"}`} style={{ margin: 0 }}>{late > 0 ? `Denda keterlambatan: ${fmtRp(late)}` : "Tidak ada denda."}</p>
          {r.returnedAt && !running && (
            <div className="adm-corr">
              {!corrOpen ? <div><Button variant="outline" onClick={() => setCorrOpen(true)}>Koreksi waktu kembali</Button></div> : (
                <>
                  <Field label="Waktu kembali yang benar"><input type="datetime-local" value={corrAt} max={fromMs(Date.now() + 5 * 60000)} onChange={(e) => setCorrAt(e.target.value)} /></Field>
                  <Field label="Alasan koreksi" hint="Wajib. Tercatat di riwayat. Koreksi tidak mengirim pesan apa pun ke customer."><input value={corrWhy} onChange={(e) => setCorrWhy(e.target.value)} placeholder="Mis. admin lupa submit, unit kembali pukul 13.10" /></Field>
                  <div className="adm-inline"><Button onClick={() => { const res = correctReturn(r.id, corrAt, corrWhy); toast(res.ok ? "Waktu kembali dikoreksi, denda dihitung ulang." : res.reason); if (res.ok) { setCorrOpen(false); setCorrWhy(""); } }}>Simpan koreksi</Button><Button variant="ghost" onClick={() => setCorrOpen(false)}>Batal</Button></div>
                </>
              )}
              {!!r.returnCorrections?.length && <ul>{r.returnCorrections.map((c, i) => <li key={i}>{fmtDT(c.at)}: {fmtDT(c.from)} → {fmtDT(c.to)} ({c.reason})</li>)}</ul>}
            </div>
          )}
        </section>
      )}

      <details className="adm-sec adm-hist"><summary>Riwayat ({r.events.length})</summary>
        <ul className="adm-timeline">{[...r.events].reverse().map((e, i) => <li key={i}><time>{fmtDT(e.at)}</time>{e.text}</li>)}</ul>
      </details>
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
      if (flowDb) {
        const path = r.docs?.[k]; const url = path ? await signedDocUrl(path) : null;
        if (url && live) setUrls((p) => ({ ...p, [k]: { url, pdf: path!.endsWith(".pdf") } }));
        return;
      }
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
