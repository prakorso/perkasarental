import { useEffect, useId, useMemo, useState } from "react";
import { catalog } from "../lib/catalog";
import { toISODate, validateInquiry, type InquiryErrors, type InquiryValues, type ServiceType } from "../lib/validation";
import { Icon } from "./Icon";
import { estimate } from "../lib/pricing";
import { TIME_SLOTS } from "../lib/rental";

const nextDay = (iso: string): string => { const d = new Date(`${iso}T00:00:00Z`); d.setUTCDate(d.getUTCDate() + 1); return d.toISOString().slice(0, 10); };
import { formatRupiah } from "../lib/format";
import formSide from "../assets/form-side.webp";
import { InquiryError, getUnavailableRanges, overlapsRanges, submitInquiry, type DateRange } from "../lib/api";

const DRIVER_NOTE = "Biaya ini hanya untuk jasa sopir. Belum termasuk bensin, tol, parkir, dan biaya perjalanan lainnya.";

interface Props { vehicleId: string; onVehicleChange: (id: string) => void; }

const initial = (vehicleId: string): InquiryValues => ({
  name: "", phone: "", vehicleId, startDate: "", startTime: "", endDate: "", service: "self-drive", notes: "",
});

export function RentalInquiryForm({ vehicleId, onVehicleChange }: Props) {
  const uid = useId();
  const today = useMemo(() => toISODate(new Date()), []);
  const [values, setValues] = useState<InquiryValues>(() => initial(vehicleId));
  const [submitted, setSubmitted] = useState(false);
  const [status, setStatus] = useState<"idle" | "loading" | "success">("idle");
  const [result, setResult] = useState<{ code: string; demo: boolean } | null>(null);
  const [failure, setFailure] = useState("");
  const [honeypot, setHoneypot] = useState("");
  const [showDriverInfo, setShowDriverInfo] = useState(false);
  const [taken, setTaken] = useState<DateRange[]>([]);
  useEffect(() => {
    let live = true;
    setTaken([]);
    if (values.vehicleId) void getUnavailableRanges(values.vehicleId).then((r) => { if (live) setTaken(r); });
    return () => { live = false; };
  }, [values.vehicleId]);
  const conflict = overlapsRanges(taken, values.startDate, values.endDate);
  const vehicles = catalog.vehicles;
  const ids = useMemo(() => vehicles.map((v) => v.id), [vehicles]);

  // Sinkron dua arah: pilihan dari katalog -> form.
  useEffect(() => { setValues((v) => (v.vehicleId === vehicleId ? v : { ...v, vehicleId })); }, [vehicleId]);

  const errors: InquiryErrors = useMemo(() => validateInquiry(values, today, ids), [values, today, ids]);
  const show = (k: keyof InquiryErrors) => (submitted ? errors[k] : undefined);

  const vehicle = vehicles.find((x) => x.id === values.vehicleId);
  const quote = estimate(vehicle, values.service, values.startDate, values.endDate);

  const set = <K extends keyof InquiryValues>(k: K, val: InquiryValues[K]) => setValues((v) => ({ ...v, [k]: val }));

  const onStart = (val: string) =>
    setValues((v) => ({ ...v, startDate: val, endDate: v.endDate && v.endDate <= val ? "" : v.endDate }));

  const onSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
    if (Object.keys(errors).length || honeypot || status === "loading") {
      if (Object.keys(errors).length) {
        const first = (["name", "phone", "vehicleId", "startDate", "startTime", "endDate"] as const).find((k) => errors[k]);
        if (first) document.getElementById(`${uid}-${first}`)?.focus();
      }
      return;
    }
    setStatus("loading"); setFailure("");
    const label = vehicles.find((x) => x.id === values.vehicleId)?.name ?? values.vehicleId;
    submitInquiry(values, label, honeypot, values.vehicleId)
      .then((r) => { setResult(r); setStatus("success"); })
      .catch((err: unknown) => { setFailure(err instanceof InquiryError ? err.message : "Terjadi kesalahan. Coba lagi."); setStatus("idle"); });
  };

  const reset = () => { setValues(initial(vehicleId)); setSubmitted(false); setStatus("idle"); setResult(null); setFailure(""); };

  const field = (k: keyof InquiryErrors) => ({
    id: `${uid}-${k}`,
    "aria-invalid": show(k) ? true : undefined,
    "aria-describedby": show(k) ? `${uid}-${k}-err` : undefined,
  });
  const err = (k: keyof InquiryErrors) =>
    show(k) ? <p className="field__error" id={`${uid}-${k}-err`} role="alert">{errors[k]}</p> : null;

  return (
    <section id="sewa" className="section inquiry" aria-labelledby="sewa-title">
      <div className="container">
        <div className="inquiry__box">
          <div className="inquiry__intro">
            <div>
              <span className="inquiry__dash" aria-hidden="true" />
              <h2 id="sewa-title">Cek Ketersediaan Unit</h2>
              <p>Isi data di bawah ini. Tim kami akan menghubungimu lewat WhatsApp untuk konfirmasi ketersediaan dan harga.</p>
            </div>
            <img className="inquiry__img" src={formSide} alt="" loading="lazy" width={678} height={280} />
          </div>

          <div className="inquiry__panel">
            {status === "success" ? (
              <div className="success" role="status">
                <span className="success__icon"><Icon name="check" size={30} stroke={2.2} /></span>
                {result?.demo ? (
                  <><h3>Permintaan tersimpan (demo)</h3>
                  <p>Ini tampilan <strong>demo</strong>: permintaan hanya tersimpan di browser ini. Kode: <strong>{result?.code}</strong></p></>
                ) : (
                  <><h3>Permintaan terkirim</h3>
                  <p>Terima kasih. Tim kami akan menghubungimu lewat WhatsApp untuk konfirmasi ketersediaan dan harga.</p>
                  <p>Kode permintaanmu: <strong>{result?.code}</strong></p></>
                )}
                <button type="button" className="btn btn--outline" onClick={reset}>Isi form lagi</button>
              </div>
            ) : (
              <form noValidate onSubmit={onSubmit} aria-busy={status === "loading"}>
                <div className="form-grid">
                  <div className="field">
                    <label htmlFor={`${uid}-name`}>Nama Lengkap <span className="req" aria-hidden="true">*</span></label>
                    <input {...field("name")} type="text" autoComplete="name" required placeholder="Masukkan nama lengkap"
                      value={values.name} onChange={(e) => set("name", e.target.value)} />
                    {err("name")}
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-phone`}>Nomor WhatsApp <span className="req" aria-hidden="true">*</span></label>
                    <input {...field("phone")} type="tel" inputMode="tel" autoComplete="tel" required placeholder="08xxxxxxxxxx"
                      value={values.phone} onChange={(e) => set("phone", e.target.value)} />
                    {err("phone")}
                  </div>
                  <div className="field field--full">
                    <label htmlFor={`${uid}-vehicleId`}>Pilih Unit / Kendaraan <span className="req" aria-hidden="true">*</span></label>
                    <div className="select">
                      <select {...field("vehicleId")} required value={values.vehicleId}
                        onChange={(e) => { set("vehicleId", e.target.value); onVehicleChange(e.target.value); }}>
                        <option value="">Pilih unit kendaraan</option>
                        {vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}
                      </select>
                      <Icon name="chevron" size={18} />
                    </div>
                    {err("vehicleId")}
                  </div>
                  <div className="field">
                    <label htmlFor={`${uid}-startDate`}>Tanggal Mulai Sewa <span className="req" aria-hidden="true">*</span></label>
                    <input {...field("startDate")} type="date" required min={today} value={values.startDate} onChange={(e) => onStart(e.target.value)} />
                    {err("startDate")}
                  </div>
                  {values.startDate && (
                    <div className="field">
                      <label htmlFor={`${uid}-startTime`}>Jam Mulai <span className="req" aria-hidden="true">*</span></label>
                      <div className="select">
                        <select {...field("startTime")} required value={values.startTime} onChange={(e) => set("startTime", e.target.value)}>
                          <option value="">Pilih jam</option>
                          {TIME_SLOTS.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <Icon name="chevron" size={18} />
                      </div>
                      {err("startTime")}
                    </div>
                  )}
                  <div className="field field--full">
                    <label htmlFor={`${uid}-endDate`}>Tanggal Selesai Sewa <span className="req" aria-hidden="true">*</span></label>
                    <input {...field("endDate")} type="date" required min={nextDay(values.startDate || today)} value={values.endDate} onChange={(e) => set("endDate", e.target.value)} />
                    {values.startDate && values.startTime && <p className="field__hint">Unit dikembalikan pukul {values.startTime} (sama dengan jam mulai).</p>}
                    {err("endDate")}
                  </div>
                </div>

                <fieldset className="service">
                  <legend>Pilihan Layanan <span className="req" aria-hidden="true">*</span></legend>
                  <div className="service__opts">
                    {([["self-drive", "Tanpa Sopir", "(Self-drive)"], ["with-driver", "Dengan Sopir", ""]] as [ServiceType, string, string][]).map(([val, label, sub]) => (
                      <div key={val} className="radio-wrap">
                        <label className={`radio-card${values.service === val ? " radio-card--on" : ""}`}>
                          <input type="radio" name={`${uid}-service`} value={val} checked={values.service === val} onChange={() => set("service", val)} />
                          <span className="radio-card__dot" aria-hidden="true" />
                          <span>{label}{sub && <small>{sub}</small>}
                            {vehicle && <small className="radio-card__price">{val === "with-driver" ? `+ ${formatRupiah(vehicle.driverPerDay)} / hari` : `${formatRupiah(vehicle.pricePerDay)} / hari`}</small>}
                          </span>
                        </label>
                        {val === "with-driver" && (
                          <>
                            <button type="button" className="info-btn" aria-label="Info biaya sopir" aria-expanded={showDriverInfo} aria-controls={`${uid}-driver-info`}
                              onClick={() => setShowDriverInfo((x) => !x)} onBlur={() => setShowDriverInfo(false)}
                              onKeyDown={(e) => { if (e.key === "Escape") setShowDriverInfo(false); }}>
                              <Icon name="info" size={18} />
                            </button>
                            <p id={`${uid}-driver-info`} role="tooltip" className={`info-pop${showDriverInfo ? " info-pop--on" : ""}`}>{DRIVER_NOTE}</p>
                          </>
                        )}
                      </div>
                    ))}
                  </div>
                </fieldset>

                {conflict && (
                  <p className="avail-warn" role="status">Unit ini sudah terisi pada sebagian tanggal tersebut. Kamu tetap bisa mengirim permintaan, nanti tim kami bantu cari tanggal atau unit lain.</p>
                )}
                <div className="quote" aria-live="polite">
                  {!vehicle ? <p className="quote__hint">Pilih unit untuk melihat estimasi harga.</p> : (
                    <>
                      <dl>
                        <div><dt>Sewa {vehicle.name}</dt><dd>{formatRupiah(vehicle.pricePerDay)} / hari</dd></div>
                        {values.service === "with-driver" && <div><dt>Tambahan sopir</dt><dd>{formatRupiah(vehicle.driverPerDay)} / hari</dd></div>}
                        <div><dt>Tarif per hari</dt><dd>{formatRupiah(quote.perDay)}</dd></div>
                        {quote.days > 0 && <div><dt>Durasi</dt><dd>{quote.days} hari</dd></div>}
                      </dl>
                      <p className="quote__total"><span>{quote.days > 0 ? "Estimasi total" : "Estimasi per hari"}</span><strong>{formatRupiah(quote.days > 0 ? quote.total : quote.perDay)}</strong></p>
                      {quote.days === 0 && <p className="quote__hint">Isi tanggal sewa untuk melihat total.</p>}
                    </>
                  )}
                  <p className="quote__note">{values.service === "with-driver" ? "Biaya sopir belum termasuk bensin, tol, parkir, dll. " : ""}Estimasi awal, belum termasuk biaya lain. Harga final dikonfirmasi tim kami lewat WhatsApp.</p>
                </div>

                <div className="field">
                  <label htmlFor={`${uid}-notes`}>Catatan <span className="opt">(Opsional)</span></label>
                  <textarea id={`${uid}-notes`} rows={3} placeholder="Tulis kebutuhan atau pertanyaan lainnya..."
                    value={values.notes} onChange={(e) => set("notes", e.target.value)} />
                </div>

                <div className="hp" aria-hidden="true">
                  <label>Jangan diisi<input tabIndex={-1} autoComplete="off" value={honeypot} onChange={(e) => setHoneypot(e.target.value)} /></label>
                </div>

                {failure && <p className="field__error" role="alert">{failure}</p>}
                <button type="submit" className="btn btn--primary btn--block" disabled={status === "loading"}>
                  {status === "loading" ? <><span className="spinner" aria-hidden="true" /> Memproses…</> : "Submit Form"}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
