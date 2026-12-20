import { useEffect, useMemo, useState } from "react";
import { catalog } from "../lib/catalog";
import { billedDays, DEFAULT_DELIVERY_TIERS, fromMs, isLocalDateTime, needsCollateral } from "../lib/rental";
import { formatRupiah, normalizePhone } from "../lib/format";
import { prefillFromRef, submitRentalForm } from "../admin/rentalStore";
import { BrandMark } from "./BrandMark";
import { Icon } from "./Icon";

type Service = "self_drive" | "with_driver";
const DOCS = [["ktp", "KTP"], ["kk", "Kartu Keluarga (KK)"], ["sim", "SIM"]] as const;
type DocKey = (typeof DOCS)[number][0];
const MAX_MB = 5;
const OK_TYPES = ["image/jpeg", "image/png", "image/webp", "application/pdf"];

/** Form booking detail untuk customer (link dikirim admin lewat WhatsApp). Mode prototipe: data hanya di browser ini. */
export function RentalForm() {
  useEffect(() => { const m = document.createElement("meta"); m.name = "robots"; m.content = "noindex,nofollow"; document.head.appendChild(m); document.title = "Form Booking · Perkasa Rent"; return () => m.remove(); }, []);
  const q = useMemo(() => new URLSearchParams(location.search), []);
  const now = useMemo(() => fromMs(Date.now()), []);
  const ref = q.get("ref") ?? "";
  const pre = useMemo(() => (ref ? prefillFromRef(ref) : null), [ref]);
  const [v, setV] = useState({
    name: pre?.name ?? "", wa: pre?.whatsapp ?? "", unit: pre ? (catalog.vehicles.find((x) => x.name === pre.requestedVehicle)?.id ?? "") : (q.get("unit") ?? ""), service: (pre?.service ?? "self_drive") as Service,
    startAt: pre?.startAt ?? q.get("mulai") ?? "", endAt: pre?.endAt ?? q.get("selesai") ?? "", address: "", mapLink: "", notes: pre?.notes ?? "", agree: false,
  });
  const [files, setFiles] = useState<Record<DocKey, File | null>>({ ktp: null, kk: null, sim: null });
  const [fileErr, setFileErr] = useState<Partial<Record<DocKey, string>>>({});
  const [submitted, setSubmitted] = useState(false);
  const [done, setDone] = useState<{ rentalCode: string; customerCode: string } | null>(null);
  const [fail, setFail] = useState("");
  const set = <K extends keyof typeof v>(k: K, val: (typeof v)[K]) => setV((p) => ({ ...p, [k]: val }));

  const unit = catalog.vehicles.find((x) => x.id === v.unit);
  const days = billedDays(v.startAt, v.endAt);
  const perDay = unit ? unit.pricePerDay + (v.service === "with_driver" ? unit.driverPerDay : 0) : 0;

  const errors: Record<string, string> = {};
  if (v.name.trim().length < 2) errors.name = "Isi nama lengkap sesuai KTP.";
  if (!normalizePhone(v.wa)) errors.wa = "Nomor WhatsApp belum valid.";
  if (!unit) errors.unit = "Pilih unit.";
  if (!isLocalDateTime(v.startAt) || v.startAt < now) errors.startAt = "Pilih tanggal dan jam mulai (tidak boleh lampau).";
  if (!isLocalDateTime(v.endAt) || days < 1) errors.endAt = "Jam selesai harus setelah jam mulai.";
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
  function onSubmit(e: React.FormEvent) {
    e.preventDefault(); setSubmitted(true); setFail("");
    if (Object.keys(errors).length || Object.values(fileErr).some(Boolean)) return;
    const r = submitRentalForm({
      name: v.name, whatsapp: v.wa, requestedVehicle: unit!.name, service: v.service, startAt: v.startAt, endAt: v.endAt,
      dailyRate: unit!.pricePerDay, driverRate: unit!.driverPerDay, address: v.address, mapLink: v.mapLink, notes: v.notes,
      docs: { ktp: files.ktp!.name, kk: files.kk!.name, sim: files.sim!.name }, ref: pre ? ref : undefined,
    });
    if (!r.ok) return setFail(r.reason);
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
            <p>Kode booking: <strong>{done.rentalCode}</strong> · Kode customer: <strong>{done.customerCode}</strong></p>
            <p>Admin kami akan memeriksa dokumenmu dan menghubungi lewat WhatsApp untuk konfirmasi.</p>
            <p className="rform__demo">Mode prototipe: data hanya tersimpan di browser ini dan file belum diunggah ke server.</p>
          </div>
        ) : (
          <form noValidate onSubmit={onSubmit} className="rform__form">
            <h1>Form Booking</h1>
            <p className="rform__lead">{pre ? `Permintaan ${ref}: data awalmu sudah terisi. Tambahkan alamat dan dokumen.` : "Lengkapi data di bawah ini. Dokumen dikirim lewat form ini, bukan lewat chat."}</p>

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
                  <div className="select"><select value={v.unit} onChange={(e) => set("unit", e.target.value)}><option value="">Pilih unit</option>{catalog.vehicles.map((x) => <option key={x.id} value={x.id}>{x.name}</option>)}</select><Icon name="chevron" size={18} /></div>{err("unit")}</div>
                <div className="field"><label>Mulai (tanggal & jam)</label><input type="datetime-local" min={now} value={v.startAt} onChange={(e) => set("startAt", e.target.value)} />{err("startAt")}</div>
                <div className="field"><label>Selesai (tanggal & jam)</label><input type="datetime-local" min={v.startAt || now} value={v.endAt} onChange={(e) => set("endAt", e.target.value)} />{err("endAt")}</div>
              </div>
              <fieldset className="service"><legend>Layanan</legend>
                <div className="service__opts">
                  {([["self_drive", "Tanpa Sopir (Self-drive)"], ["with_driver", "Dengan Sopir"]] as [Service, string][]).map(([k, label]) => (
                    <div key={k} className="radio-wrap"><label className={`radio-card${v.service === k ? " radio-card--on" : ""}`}><input type="radio" name="svc" checked={v.service === k} onChange={() => set("service", k)} /><span className="radio-card__dot" aria-hidden="true" /><span>{label}</span></label></div>
                  ))}
                </div>
                {v.service === "with_driver" && <p className="rform__hint">Biaya sopir hanya untuk jasa sopir. Belum termasuk bensin, tol, parkir, dan biaya perjalanan lainnya.</p>}
              </fieldset>
            </section>

            <section className="rform__card">
              <h2>3. Pengantaran</h2>
              <p className="rform__hint">Unit selalu diantar ke alamatmu dan dijemput kembali. Ongkos: sampai 5 km gratis, di atas 5–10 km {formatRupiah(DEFAULT_DELIVERY_TIERS[1].fee)}, di atas 10–20 km {formatRupiah(DEFAULT_DELIVERY_TIERS[2].fee)}. Di atas 20 km dihitung manual oleh admin.</p>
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
                  {needsCollateral(v.startAt, v.endAt) && <li><span>Sewa lebih dari 3 hari</span><strong>Wajib jaminan 1 unit motor</strong></li>}
                </ul>
              ) : <p className="rform__hint">Pilih unit dan jadwal untuk melihat estimasi.</p>}
              <p className="rform__hint">Harga di atas estimasi. Total final dikonfirmasi admin sebelum unit diantar. Keterlambatan lebih dari 30 menit dikenakan denda sesuai syarat dan ketentuan.</p>
              <label className="rform__agree"><input type="checkbox" checked={v.agree} onChange={(e) => set("agree", e.target.checked)} /> Saya menyetujui syarat dan ketentuan sewa serta pemrosesan data pribadi saya untuk keperluan verifikasi.</label>{err("agree")}
              {fail && <p className="field__error" role="alert">{fail}</p>}
              <button type="submit" className="btn btn--primary rform__submit">Kirim Form</button>
            </section>
          </form>
        )}
      </main>
    </div>
  );
}
