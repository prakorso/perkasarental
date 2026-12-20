import { useEffect, useRef, useState } from "react";
import { Button, Modal, useToast } from "./ui";
import { patchRental, type RCustomer, type Rental } from "./rentalStore";
import { AGREEMENT_VERSION, agreementSections, sha256, type AgreementInput } from "../lib/agreement";
import { catalog } from "../lib/catalog";

export function agreementInput(r: Rental, c: RCustomer | undefined): AgreementInput {
  return {
    code: r.code, customerName: c?.name ?? "", customerCode: c?.code ?? "", whatsapp: c?.whatsapp ?? "", unitName: r.vehicleName ?? catalog.vehicles.find((v) => v.id === r.vehicleId)?.name ?? "-",
    service: r.service, startAt: r.startAt, endAt: r.endAt, dailyRate: r.dailyRate, driverRate: r.driverRate, address: r.address, distanceKm: r.distanceKm, deliveryFee: r.deliveryFee,
  };
}

const esc = (s: string) => s.replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]!);

/** Buka jendela cetak (pengguna memilih "Simpan sebagai PDF"). */
export function printAgreement(r: Rental, c: RCustomer | undefined) {
  const secs = agreementSections(agreementInput(r, c));
  const w = window.open("", "_blank"); if (!w) return false;
  w.document.write(`<!doctype html><html lang="id"><head><meta charset="utf-8"><title>Surat Pernyataan ${esc(r.code)}</title>
<style>body{font:13px/1.55 Inter,Arial,sans-serif;max-width:720px;margin:24px auto;padding:0 20px;color:#171717}h1{font-size:18px;margin:0 0 4px}h2{font-size:14px;margin:18px 0 4px}p{margin:3px 0}.draft{border:1px solid #b00e1b;color:#b00e1b;padding:6px 10px;margin:10px 0;font-weight:600}.sig{margin-top:28px}.sig img{height:90px;border-bottom:1px solid #171717}.meta{font-size:11px;color:#55575b;margin-top:14px;word-break:break-all}</style></head><body>
<h1>SURAT PERNYATAAN DAN PERJANJIAN SEWA KENDARAAN</h1><p>Perkasa Rent · Versi ${AGREEMENT_VERSION}</p>
<div class="draft">DRAF — belum direview pihak hukum. Bukan dokumen final.</div>
${secs.map((s) => `<h2>${esc(s.title)}</h2>${s.paragraphs.map((p) => `<p>${esc(p)}</p>`).join("")}`).join("")}
<div class="sig"><p>Penyewa: ${esc(c?.name ?? "")}</p>${r.agreement ? `<img src="${r.agreement.signature}" alt="Tanda tangan"><p>Ditandatangani ${esc(r.agreement.signedAt.replace("T", " "))}</p><p class="meta">Versi ${esc(r.agreement.version)} · SHA-256 ${esc(r.agreement.hash)}</p>` : "<p>(belum ditandatangani)</p>"}</div>
<script>window.onload=function(){setTimeout(function(){window.print()},300)}</script></body></html>`);
  w.document.close(); return true;
}

function SignaturePad({ onChange }: { onChange: (dataUrl: string | null) => void }) {
  const ref = useRef<HTMLCanvasElement>(null);
  const drawing = useRef(false); const dirty = useRef(false);
  useEffect(() => {
    const cv = ref.current!; const dpr = window.devicePixelRatio || 1; const rect = cv.getBoundingClientRect();
    cv.width = rect.width * dpr; cv.height = rect.height * dpr;
    const ctx = cv.getContext("2d")!; ctx.scale(dpr, dpr); ctx.lineWidth = 2.2; ctx.lineCap = "round"; ctx.lineJoin = "round"; ctx.strokeStyle = "#171717";
  }, []);
  const pos = (e: React.PointerEvent) => { const r = ref.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const down = (e: React.PointerEvent) => { drawing.current = true; ref.current!.setPointerCapture(e.pointerId); const c = ref.current!.getContext("2d")!; const p = pos(e); c.beginPath(); c.moveTo(p.x, p.y); };
  const move = (e: React.PointerEvent) => { if (!drawing.current) return; const c = ref.current!.getContext("2d")!; const p = pos(e); c.lineTo(p.x, p.y); c.stroke(); dirty.current = true; };
  const up = () => { if (!drawing.current) return; drawing.current = false; if (dirty.current) onChange(ref.current!.toDataURL("image/png")); };
  const clear = () => { const cv = ref.current!; cv.getContext("2d")!.clearRect(0, 0, cv.width, cv.height); dirty.current = false; onChange(null); };
  return (
    <div className="sigpad">
      <canvas ref={ref} onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerLeave={up} aria-label="Area tanda tangan" />
      <Button variant="ghost" onClick={clear}>Hapus</Button>
    </div>
  );
}

export function AgreementModal({ r, c, onClose }: { r: Rental; c: RCustomer | undefined; onClose: () => void }) {
  const toast = useToast();
  const [sig, setSig] = useState<string | null>(null);
  const [read, setRead] = useState(false);
  const [busy, setBusy] = useState(false);
  const secs = agreementSections(agreementInput(r, c));
  const signed = r.agreement;
  async function save() {
    if (!sig) return toast("Customer belum menandatangani.");
    if (!read) return toast("Centang bahwa customer sudah membaca surat.");
    setBusy(true);
    const hash = await sha256(secs.map((s) => `${s.title}\n${s.paragraphs.join("\n")}`).join("\n\n"));
    const at = new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16);
    patchRental(r.id, { agreement: { version: AGREEMENT_VERSION, hash, signedAt: at, signature: sig, ua: navigator.userAgent.slice(0, 160) } }, `Surat pernyataan ditandatangani customer (versi ${AGREEMENT_VERSION}).`);
    setBusy(false); toast("Surat pernyataan tersimpan."); onClose();
  }
  return (
    <Modal wide title={`Surat pernyataan · ${r.code}`} onClose={onClose} footer={
      <>
        <Button variant="outline" onClick={() => { if (!printAgreement(r, c)) toast("Pop-up diblokir. Izinkan pop-up untuk mencetak."); }}>Cetak / simpan PDF</Button>
        {signed ? <Button variant="outline" onClick={onClose}>Tutup</Button> : <Button disabled={busy} onClick={save}>Simpan tanda tangan</Button>}
      </>}>
      <p className="rform__warn">Draf versi {AGREEMENT_VERSION}: belum direview pihak hukum. Jangan dipakai untuk sewa sungguhan sebelum direview.</p>
      <div className="agr-doc">
        {secs.map((s) => <section key={s.title}><h3>{s.title}</h3>{s.paragraphs.map((p, i) => <p key={i}>{p}</p>)}</section>)}
      </div>
      {signed ? (
        <div className="adm-sec"><h3>Sudah ditandatangani</h3><img className="agr-sig" src={signed.signature} alt="Tanda tangan customer" /><p className="adm-sub">{c?.name} · {signed.signedAt.replace("T", " ")} · versi {signed.version}</p><p className="adm-sub" style={{ wordBreak: "break-all" }}>SHA-256: {signed.hash}</p></div>
      ) : (
        <div className="adm-sec"><h3>Tanda tangan customer</h3>
          <label className="adm-check"><input type="checkbox" checked={read} onChange={(e) => setRead(e.target.checked)} /> Customer sudah membaca dan menyetujui isi surat di atas</label>
          <SignaturePad onChange={setSig} />
        </div>
      )}
    </Modal>
  );
}
