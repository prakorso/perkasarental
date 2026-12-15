import { useEffect, useMemo, useState } from "react";
import { formatRupiah, normalizePhone } from "../lib/format";
import { enabledServices, estimate } from "../lib/pricing";
import { buildMessage, buildWhatsAppUrl, configuredNumber, makeLeadCode } from "../lib/whatsapp";
import { SERVICE_LABEL, type ServiceCode, type Vehicle } from "../types";

interface Props {
  vehicles: Vehicle[];
  preset: { slug: string; service: ServiceCode; nonce: number } | null;
}

const today = () => new Date().toISOString().slice(0, 10);
const WA_NUMBER = configuredNumber(import.meta.env.VITE_WHATSAPP_NUMBER);

export function BookingForm({ vehicles, preset }: Props) {
  const bookable = useMemo(() => vehicles.filter((v) => enabledServices(v).length > 0), [vehicles]);
  const [slug, setSlug] = useState(bookable[0]?.slug ?? "");
  const [service, setService] = useState<ServiceCode>("self_drive");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [pickup, setPickup] = useState("");
  const [ret, setRet] = useState("");
  const [location, setLocation] = useState("");
  const [notes, setNotes] = useState("");
  const [consent, setConsent] = useState(false);
  const [trap, setTrap] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sentCode, setSentCode] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const vehicle = bookable.find((v) => v.slug === slug);
  const services = vehicle ? enabledServices(vehicle) : [];

  useEffect(() => {
    if (preset && bookable.some((v) => v.slug === preset.slug)) {
      setSlug(preset.slug);
      setService(preset.service);
    }
  }, [preset, bookable]);

  useEffect(() => {
    if (vehicle && !services.includes(service)) setService(services[0]);
  }, [vehicle, services, service]);

  const est = vehicle && pickup && ret ? estimate(vehicle, service, pickup, ret) : null;

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (name.trim().length < 2) e.name = "Isi nama lengkap.";
    if (!normalizePhone(phone)) e.phone = "Nomor WhatsApp tidak valid (contoh 0812xxxxxxxx).";
    if (!vehicle) e.vehicle = "Pilih unit.";
    if (!pickup) e.pickup = "Pilih tanggal ambil.";
    else if (pickup < today()) e.pickup = "Tanggal ambil tidak boleh sebelum hari ini.";
    if (!ret) e.ret = "Pilih tanggal kembali.";
    else if (pickup && ret < pickup) e.ret = "Tanggal kembali harus sama atau setelah tanggal ambil.";
    if (!consent) e.consent = "Centang persetujuan untuk melanjutkan.";
    return e;
  }

  // Setelah percobaan kirim pertama, perbarui pesan error secara langsung saat isian berubah.
  useEffect(() => {
    if (submitted) setErrors(validate());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [submitted, name, phone, slug, pickup, ret, consent]);

  function onSubmit(ev: React.FormEvent) {
    ev.preventDefault();
    if (trap) return; // honeypot
    setSubmitted(true);
    const e = validate();
    setErrors(e);
    if (Object.keys(e).length || !vehicle || !WA_NUMBER) return;
    const code = makeLeadCode();
    const msg = buildMessage(
      { name, phone: normalizePhone(phone)!, vehicleName: vehicle.name, service, pickupDate: pickup, returnDate: ret, location, notes, estimate: est },
      code,
    );
    setSentCode(code);
    window.open(buildWhatsAppUrl(WA_NUMBER, msg), "_blank", "noopener");
  }

  const err = (k: string) => (errors[k] ? <p className="error" role="alert">{errors[k]}</p> : null);

  return (
    <form className="form" onSubmit={onSubmit} noValidate>
      {!WA_NUMBER && (
        <p className="notice" role="status">
          Nomor WhatsApp belum diatur (<code>VITE_WHATSAPP_NUMBER</code>). Form tidak bisa dikirim sebelum nomor diisi.
        </p>
      )}
      <div className="grid-2">
        <label>
          Nama lengkap
          <input value={name} onChange={(e) => setName(e.target.value)} autoComplete="name" required />
          {err("name")}
        </label>
        <label>
          Nomor WhatsApp
          <input value={phone} onChange={(e) => setPhone(e.target.value)} inputMode="tel" autoComplete="tel" placeholder="0812xxxxxxxx" required />
          {err("phone")}
        </label>
      </div>
      <div className="grid-2">
        <label>
          Unit
          <select value={slug} onChange={(e) => setSlug(e.target.value)}>
            {bookable.map((v) => (
              <option key={v.slug} value={v.slug}>
                {v.name}
              </option>
            ))}
          </select>
          {err("vehicle")}
        </label>
        <fieldset>
          <legend>Layanan</legend>
          <div className="radios">
            {services.map((s) => (
              <label key={s} className={`radio ${service === s ? "on" : ""}`}>
                <input type="radio" name="service" checked={service === s} onChange={() => setService(s)} />
                {SERVICE_LABEL[s]} · {formatRupiah(vehicle!.services[s].pricePerDay)}/hari
              </label>
            ))}
          </div>
        </fieldset>
      </div>
      <div className="grid-2">
        <label>
          Tanggal ambil
          <input type="date" value={pickup} min={today()} onChange={(e) => setPickup(e.target.value)} required />
          {err("pickup")}
        </label>
        <label>
          Tanggal kembali
          <input type="date" value={ret} min={pickup || today()} onChange={(e) => setRet(e.target.value)} required />
          {err("ret")}
        </label>
      </div>
      <label>
        Lokasi jemput / antar <span className="muted">(opsional)</span>
        <input value={location} onChange={(e) => setLocation(e.target.value)} />
      </label>
      <label>
        Catatan <span className="muted">(opsional)</span>
        <textarea rows={3} value={notes} onChange={(e) => setNotes(e.target.value)} />
      </label>
      <div className="hp" aria-hidden="true">
        <label>
          Jangan diisi
          <input tabIndex={-1} autoComplete="off" value={trap} onChange={(e) => setTrap(e.target.value)} />
        </label>
      </div>
      {est && (
        <p className="estimate">
          Estimasi: <strong>{formatRupiah(est.total)}</strong> ({est.days} hari × {formatRupiah(est.perDay)}). Harga final dikonfirmasi admin.
        </p>
      )}
      <label className="check">
        <input type="checkbox" checked={consent} onChange={(e) => setConsent(e.target.checked)} />
        <span>Saya setuju nama dan nomor saya dipakai untuk memproses pemesanan lewat WhatsApp.</span>
      </label>
      {err("consent")}
      <button type="submit" className="btn btn-wa" disabled={!WA_NUMBER}>
        Kirim lewat WhatsApp
      </button>
      {sentCode && (
        <p className="success" role="status">
          WhatsApp dibuka dengan kode <strong>{sentCode}</strong>. Kirim pesannya, lalu admin akan meminta dokumen yang diperlukan. Ini belum konfirmasi pesanan.
        </p>
      )}
    </form>
  );
}
