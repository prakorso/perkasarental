import { useEffect, useMemo, useState } from "react";
import { catalog } from "../lib/catalog";
import { billedDays, DEFAULT_DELIVERY_TIERS, fromMs, isLocalDateTime, needsCollateral } from "../lib/rental";
import { formatRupiah, normalizePhone } from "../lib/format";
import { prefillFromRef, submitRentalForm } from "../admin/rentalStore";
import { saveDoc } from "../lib/docStore";
import { flowDb } from "../lib/api";
import { attachRentalDocs, getRentalForm, submitRentalForm as submitRemote, FormError } from "../lib/rentalFormApi";
import { uploadCustomerDoc } from "../lib/docStorage";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";
import { termsSections } from "../lib/agreement";
import { TimeField } from "./TimeField";

type Service = "self_drive" | "with_driver";
const DOCS = [["ktp", "KTP"], ["kk", "Kartu Keluarga (KK)"], ["sim", "SIM"]] as const;
type DocKey = (typeof DOCS)[number][0];
const MAX_MB = 5;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

interface Pre { name: string; whatsapp: string; vehicleId: string; requestedVehicle: string; service: Service; startAt: string; endAt: string; notes: string; rejectReason?: string; address?: string; mapLink?: string; scheduleLocked?: boolean }
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Form booking detail untuk customer (link dikirim admin lewat WhatsApp). Mode DB: ?ref= = token acak; mode prototipe: kode, data di browser ini. */
export function RentalForm() {
  useEffect(() => { const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex,nofollow"; document.head.appendChild(m); document.title = "Form Booking · Perkasa Rent"; return () => m.remove(); }, []);
  const ref = useMemo(() => new URLSearchParams(location.search).get("ref") ?? "", []);
  const [state, setState] = useState<{ pre: Pre | null; closed: boolean } | null>(() => (flowDb && ref ? null : { pre: ref ? (prefillFromRef(ref) as Pre | null) : null, closed: false }));
  useEffect(() => {
    if (!flowDb || !ref) return;
    let live = true;
    getRentalForm(ref).then((d) => {
      if (!live) return;
      if (!d || d.closed) return setState({ pre: null, closed: true });
      setState({ closed: false, pre: { name: d.name, whatsapp: d.whatsapp, vehicleId: d.vehicleId ?? "", requestedVehicle: d.requestedVehicle, service: d.service, startAt: d.startAt, endAt: d.endAt, notes: d.notes, rejectReason: d.rejectReason ?? undefined, address: d.address, mapLink: d.mapLink, scheduleLocked: d.scheduleLocked } });
    }).catch(() => live && setState({ pre: null, closed: true }));
    return () => { live = false; };
  }, [ref]);
  if (!state) return <div className="rform"><header className="rform__head"><div className="container"><BrandMark /></div></header><main className="container rform__main"><p className="rform__hint" role="status">Memuat form…</p></main></div>;
  if (state.closed) return <div className="rform"><header className="rform__head"><div className="container"><BrandMark /></div></header><main className="container rform__main"><div className="rform__card"><h2>Tautan tidak berlaku</h2><p>Tautan form ini sudah tidak aktif atau tidak ditemukan. Hubungi admin Perkasa Rent lewat WhatsApp untuk tautan baru.</p></div></main></div>;
  return <RentalFormInner pre={state.pre} ref0={ref} />;
}

function RentalFormInner({ pre, ref0: ref }: { pre: Pre | null; ref0: string }) {
  const q = useMemo(() => new URLSearchParams(location.search), []);
  const now = useMemo(() => fromMs(Date.now()), []);
  const [v, setV] = useState({
    name: pre?.name ?? "", wa: pre ? `0${pre.whatsapp.slice(2)}` : "", unit: pre ? (catalog.vehicles.some((x) => x.id === pre.vehicleId) ? pre.vehicleId : (catalog.vehicles.find((x) => x.name === pre.requestedVehicle)?.id ?? "")) : (q.get("unit") ?? ""), service: (pre?.service ?? "self_drive") as Service,
    startDate: pre?.startAt.slice(0, 10) ?? "", startTime: pre?.startAt.slice(11) ?? "", endDate: pre?.endAt.slice(0, 10) ?? "", address: pre?.address ?? "", mapLink: pre?.mapLink ?? "", notes: pre?.notes ?? "", agree: false,
  });
  const [showTerms, setShowTerms] = useState(false);
  const [files, setFiles] = useState<Record<DocKey, File | null>>({ ktp: null, kk: null, sim: null });
  const [fileErr, setFileErr] = useState<Partial<Record<DocKey, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState<{ rentalCode: string; customerCode: string } | null>(null);
  const [fail, setFail] = useState("");
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((p) => ({ ...p, [k]: val }));

  const locked = !!pre?.scheduleLocked;
  const unit = catalog.vehicles.find((x) => x.id === v.unit);
  const startAt = v.startDate && v.startTime ? `${v.startDate}T${v.startTime}` : "";
  const endAt = v.endDate && v.startTime ? `${v.endDate}T${v.startTime}` : "";
  const days = billedDays(startAt, endAt);
  const perDay = unit ? unit.pricePerDay + (v.service === "with_driver" ? unit.driverPerDay : 0) : 0;

  const errors: Record<string, string> = {};
  if (v.name.trim().length < 2) errors.name = "Isi nama lengkap sesuai KTP.";
  if (!normalizePhone(v.wa)) errors.wa = "Nomor WhatsApp belum valid.";
  if (!unit) errors.unit = "Pilih unit.";
  if (!v.startDate) errors.startDate = "Pilih tanggal mulai.";
  else if (!v.startTime) errors.startTime = "Pilih jam mulai.";
  else if (!locked && (!isLocalDateTime(startAt) || startAt < now)) errors.startDate = "Waktu mulai tidak boleh lampau.";
  if (!v.endDate) errors.endDate = "Pilih tanggal selesai.";
  else if (v.startDate && v.endDate <= v.startDate) errors.endDate = "Tanggal selesai harus setelah tanggal mulai (minimal 1 hari).";
  if (v.address.trim().length < 10) errors.address = "Tulis alamat pengantaran selengkapnya.";
  for (const [k, label] of DOCS) if (!files[k]) errors[k] = `Unggah ${label}.`;
  if (!v.agree) errors.agree = "Centang persetujuan untuk melanjutkan.";
  const err = (k: string) => (submitted && (errors[k] || fileErr[k as DocKey]) ? <p className="field__error" role="alert">{errors[k] || fileErr[k as DocKey]}</p> : null);

  function pick(k: DocKey, f: File | undefined) {
    if (!f) return;
    if (!OK_TYPES.includes(f.type)) return setFileErr((p) => ({ ...p, [k]: "Format harus JPG, PNG, WebP, atau PDF." }));
    if (f.size > MAX_MB * 1024 * 1024) return setFileErr((p) => ({ ...p, [k]: `Ukuran maksimal ${MAX_MB} MB.` }));
    setFileErr((p) => ({ ...p, [k]: undefined })); setFiles((p) => ({ ...p, [k]: f }));
  }
  async function onSubmit(e: React.FormEvent) {
    e.preventDefault(); setSubmitted(true); setFail("");
    if (Object.keys(errors).length || Object.values(fileErr).some(Boolean)) return;
    if (flowDb) {
      try {
        const res = await submitRemote({ token: pre ? ref : undefined, name: v.name, whatsapp: v.wa, vehicleId: UUID.test(unit!.id) ? unit!.id : null, service: v.service, startDate: v.startDate, startTime: v.startTime, endDate: v.endDate, address: v.address, mapLink: v.mapLink, notes: v.notes, consent: v.agree, website: "" });
        const token = res.token ?? ref;
        const paths = await Promise.all(DOCS.map(async ([k]) => [k, await uploadCustomerDoc(token, k, files[k]!)] as const));
        await attachRentalDocs(token, Object.fromEntries(paths) as Record<DocKey, string>);
        return setDone({ rentalCode: res.code, customerCode: res.customerCode ?? "" });
      } catch (e) { return setFail(e instanceof FormError || e instanceof Error ? e.message : "Gagal mengirim form. Coba lagi."); }
    }
    const r = submitRentalForm({
      name: v.name, whatsapp: v.wa, vehicleId: unit!.id, requestedVehicle: unit!.name, service: v.service, startAt, endAt,
      dailyRate: unit!.pricePerDay, driverRate: unit!.driverPerDay, address: v.address, mapLink: v.mapLink, notes: v.notes,
      docs: { ktp: files.ktp!.name, kk: files.kk!.name, sim: files.sim!.name }, ref: pre ? ref : undefined,
    });
    if (!r.ok) return setFail(r.reason);
    try { await Promise.all(DOCS.map(([k]) => saveDoc(r.rentalCode, k, files[k]!))); } catch { /* prototipe: pratinjau dokumen tidak tersedia */ }
    setDone(r);
  }

  return (
    <div className="rform">
      <header className="rform__head"><div className="container"><BrandMark /></div></header>
      <main className="container rform__main">
        {done ? (
          <div className="rform__card success" role="status">
            <span className="success__icon"><Icon name="check" size={30} stroke={2.2} /></span>
            <h2>Form terkirim</h2>
            <p>Kode booking: <strong>{done.rentalCode}</strong>{done.customerCode && <> · Kode customer: <strong>{done.customerCode}</strong></>}</p>
            <p>Admin kami akan memeriksa dokumenmu dan menghubungi lewat WhatsApp untuk konfirmasi.</p>
            {!flowDb && <p className="rform__demo">Mode prototipe: data hanya tersimpan di browser ini dan file belum diunggah ke server.</p>}
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit} className="rform__form">
            <h1>Form Booking</h1>
            {pre?.rejectReason && <p className="rform__warn" role="status">Dokumen perlu diperbaiki: {pre.rejectReason}. Unggah ulang file yang sesuai.</p>}
            {ref && !pre && !flowDb && <p className="rform__warn" role="status">Permintaan {ref} tidak ditemukan di browser ini (prototipe menyimpan data per browser). Buka link dari browser yang sama dengan dashboard, atau isi form ini dari awal.</p>}
            <p className="rform__lead">{pre ? `Data awalmu sudah terisi. ${flowDb ? "Lengkapi" : "Tambahkan"} alamat dan dokumen.` : "Lengkapi data di bawah ini. Dokumen dikirim lewat form ini, bukan lewat chat."}</p>

            <section className="rform__card">
              <h2>1. Data diri</h2>
              <div className="form-grid">
                <div className="field"><label>Nama lengkap (sesuai KTP)</label><input type="text" readOnly={!!pre} value={v.name} onChange={(e) => set("name", e.target.value)} autoComplete="name" />{err("name")}</div>
                <div className="field"><label>Nomor WhatsApp</label><input readOnly={!!pre} value={v.wa} onChange={(e) => set("wa", e.target.value)} inputMode="tel" autoComplete="tel" placeholder="08xxxxxxxxxx" />{err("wa")}</div>
              </div>
            </section>

            <section className="rform__card">
              <h2>2. Unit & jadwal</h2>
              <div className="form-grid">
                <div className="field field--full"><label>Unit</label>
                  <div className="select"><select disabled={locked} value={v.unit} onChange={(e) => set("unit", e.target.value)}><option value="">Pilih unit</option>{catalog.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><Icon name="chevron" size={18} /></div>{err("unit")}</div>
                <div className="field"><label>Tanggal mulai</label><input type="date" disabled={locked} min={now.slice(0, 10)} value={v.startDate} onChange={(e) => setV((p) => ({ ...p, startDate: e.target.value, endDate: p.endDate && p.endDate <= e.target.value ? "" : p.endDate }))} />{err("startDate")}</div>
                {v.startDate && <div className="field"><label>Jam mulai</label><TimeField disabled={locked} value={v.startTime} onChange={(t) => set("startTime", t)} invalid={submitted && !!errors.startTime} />{err("startTime")}</div>}
                <div className="field field--full"><label>Tanggal selesai</label><input type="date" disabled={locked} min={v.startDate ? new Date(Date.parse(`${v.startDate}T00:00:00Z`) + 864e5).toISOString().slice(0, 10) : now.slice(0, 10)} value={v.endDate} onChange={(e) => set("endDate", e.target.value)} />{v.startTime && <small>Unit dikembalikan pukul {v.startTime}, sama dengan jam mulai.</small>}{err("endDate")}</div>
              </div>
              <fieldset className="service"><legend>Layanan</legend>
                <div className="service__opts">
                  {([["self_drive", "Tanpa Sopir (Self-drive)"], ["with_driver", "Dengan Sopir"]] as [Service, string][]).map(([k, label]) => (
                    <div key={k} className="radio-wrap"><label className={`radio-card${v.service === k ? " radio-card--on" : ""}`}><input type="radio" name="svc" disabled={locked} checked={v.service === k} onChange={() => set("service", k)} /><span className="radio-card__dot" aria-hidden="true" /><span>{label}</span></label></div>
                  ))}
                </div>
                {v.service === "with_driver" && <p className="rform__hint">Biaya sopir hanya untuk jasa sopir. Belum termasuk bensin, tol, parkir, dan biaya perjalanan lainnya.</p>}
              </fieldset>
            </section>

            <section className="rform__card">
              <h2>3. Pengantaran</h2>
              <p className="rform__hint">Unit diantar dan dijemput kembali ke alamatmu. Ongkos antar sesuai jarak:</p>
              <ul className="rform__tiers" aria-label="Ongkos antar">
                {DEFAULT_DELIVERY_TIERS.map((t, i) => <li key={t.upToKm}><span>{i === 0 ? 0 : DEFAULT_DELIVERY_TIERS[i - 1].upToKm}–{t.upToKm} km</span><strong>{t.fee === 0 ? "Gratis" : formatRupiah(t.fee)}</strong></li>)}
                <li><span>Di atas {DEFAULT_DELIVERY_TIERS[DEFAULT_DELIVERY_TIERS.length - 1].upToKm} km</span><strong>Hubungi admin</strong></li>
              </ul>
              <div className="form-grid">
                <div className="field field--full"><label>Alamat lengkap</label><textarea rows={3} value={v.address} onChange={(e) => set("address", e.target.value)} />{err("address")}</div>
                <div className="field field--full"><label>Link lokasi Google Maps <span className="opt">(opsional)</span></label><input type="url" value={v.mapLink} onChange={(e) => set("mapLink", e.target.value)} placeholder="https://maps.app.goo.gl/…" /></div>
              </div>
            </section>

            <section className="rform__card">
              <h2>4. Dokumen</h2>
              <p className="rform__hint">JPG, PNG, WebP, atau PDF, maksimal {MAX_MB} MB per file. Dokumen hanya dipakai untuk verifikasi sewa dan dilihat oleh tim kami.</p>
              <div className="rform__docs">
                {DOCS.map(([k, label]) => (
                  <div className="field" key={k}><label>{label}</label>
                    <input type="file" accept=".jpg,.jpeg,.png,.webp,.pdf" onChange={(e) => pick(k, e.target.files?.[0])} />
                    {files[k] && <small>{files[k]!.name}</small>}{err(k)}</div>
                ))}
              </div>
            </section>

            <section className="rform__card">
              <h2>5. Ringkasan</h2>
              {unit && days > 0 ? (
                <ul className="rform__sum">
                  <li><span>Sewa {unit.name}: {days} hari × {formatRupiah(perDay)}</span><strong>{formatRupiah(days * perDay)}</strong></li>
                  <li><span>Ongkos antar</span><strong>Dikonfirmasi admin</strong></li>
                  {needsCollateral(startAt, endAt) && <li><span>Sewa lebih dari 3 hari</span><strong>Wajib jaminan 1 unit motor</strong></li>}
                </ul>
              ) : <p className="rform__hint">Pilih unit dan jadwal untuk melihat estimasi.</p>}
              <p className="rform__hint">Harga di atas estimasi. Total final dikonfirmasi admin sebelum unit diantar. Keterlambatan lebih dari 30 menit dikenakan denda sesuai syarat dan ketentuan.</p>
              <label className="rform__agree"><input type="checkbox" checked={v.agree} onChange={(e) => set("agree", e.target.checked)} /> Saya menyetujui <button type="button" className="rform__link" onClick={(e) => { e.preventDefault(); setShowTerms(true); }}>syarat dan ketentuan sewa</button> serta pemrosesan data pribadi saya untuk keperluan verifikasi.</label>{err("agree")}
              {showTerms && (
                <div className="rform__terms" role="dialog" aria-modal="true" aria-label="Syarat dan ketentuan" onClick={() => setShowTerms(false)}>
                  <div className="rform__terms-box" onClick={(e) => e.stopPropagation()}>
                    <h3>Syarat dan ketentuan sewa</h3>
                    <p className="rform__warn">Draf, belum direview pihak hukum.</p>
                    {termsSections().map((s) => <section key={s.title}><h4>{s.title}</h4>{s.paragraphs.map((x, i) => <p key={i}>{x}</p>)}</section>)}
                    <button type="button" className="btn btn--primary" onClick={() => setShowTerms(false)}>Tutup</button>
                  </div>
                </div>
              )}
              {fail && <p className="field__error" role="alert">{fail}</p>}
              <button type="submit" className="btn btn--primary rform__submit">Kirim Form</button>
            </section>
          </form>
        )}
      </main>
    </div>
  );
}
