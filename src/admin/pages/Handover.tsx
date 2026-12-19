import { useState } from "react";
import { PageHeader } from "../Shell";
import { BookingBadge, Card, Dl, Field, Tabs, useToast, DEMO } from "../ui";
import { Icon } from "../../components/Icon";
import { bookings, customerById, diffDays, fmtDate, fmtRp, TODAY, vehicleById, type Booking } from "../mock";

type Mode = "serah" | "kembali";
const CHECK = ["Eksterior (body, kaca, lampu)", "Interior (jok, dashboard, AC)", "Ban & ban serep", "Dongkrak & segitiga pengaman", "Dokumen (STNK) di dalam unit", "Kebersihan unit"];
const FUEL = ["Kosong", "1/4", "1/2", "3/4", "Penuh"];

export function Handover() {
  const toast = useToast();
  const [mode, setMode] = useState<Mode>("serah");
  const queue = bookings.filter((b) => (mode === "serah" ? b.status === "Confirmed" : b.status === "Active" || b.status === "Overdue"));
  const [selId, setSelId] = useState<string>("");
  const sel: Booking | undefined = queue.find((b) => b.id === selId) ?? queue[0];
  const [late, setLate] = useState(0);
  const lateDays = sel && mode === "kembali" ? Math.max(diffDays(sel.end, TODAY), 0) : 0;
  const v = sel ? vehicleById(sel.vehicleId) : undefined, c = sel ? customerById(sel.customerId) : undefined;

  return (
    <>
      <PageHeader title="Serah Terima" subtitle="Catat kondisi unit saat diserahkan dan dikembalikan." />
      <Tabs label="Jenis proses" value={mode} onChange={(m) => { setMode(m); setSelId(""); }} tabs={[{ id: "serah", label: "Serah Terima" }, { id: "kembali", label: "Pengembalian" }]} />
      <div className="adm-grid adm-grid--ho">
        <Card title={mode === "serah" ? "Menunggu Serah Terima" : "Sedang Disewa"} flush>
          {queue.length === 0 ? <p className="adm-pad adm-note">Tidak ada antrean.</p> : (
            <ul className="adm-queue">
              {queue.map((b) => (
                <li key={b.id}><button type="button" className={sel?.id === b.id ? "is-on" : ""} onClick={() => setSelId(b.id)}>
                  <strong>{b.id} · {customerById(b.customerId)?.name}</strong><span>{vehicleById(b.vehicleId)?.name} · {vehicleById(b.vehicleId)?.plate}</span>
                  <small>{mode === "serah" ? `Mulai ${fmtDate(b.start)}` : `Kembali ${fmtDate(b.end)}`}</small><BookingBadge s={b.status} /></button></li>
              ))}
            </ul>
          )}
        </Card>
        {sel && v && c ? (
          <form onSubmit={(e) => { e.preventDefault(); toast(DEMO); }}>
            <Card title={`${mode === "serah" ? "Form Serah Terima" : "Form Pengembalian"} — ${sel.id}`}>
              <Dl items={[["Pelanggan", `${c.name} · ${c.wa}`], ["Unit", `${v.name} · ${v.plate}`], ["Jadwal sewa", `${fmtDate(sel.start)} – ${fmtDate(sel.end)}`], ["Layanan", sel.driver ? "Dengan Sopir" : "Self-drive"]]} />
              <div className="adm-formgrid">
                <Field label={mode === "serah" ? "Tanggal serah terima" : "Tanggal kembali aktual"}><input type="date" defaultValue={TODAY} /></Field>
                <Field label="Jam"><input type="time" defaultValue="09:00" /></Field>
                <Field label="Odometer (km)"><input type="number" min={0} defaultValue={v.odometer} /></Field>
                <Field label="Level bahan bakar"><select defaultValue="Penuh">{FUEL.map((f) => <option key={f}>{f}</option>)}</select></Field>
              </div>
              <fieldset className="adm-checks"><legend>Checklist kondisi unit</legend>
                {CHECK.map((k) => <label key={k}><input type="checkbox" defaultChecked={mode === "serah"} /> {k}</label>)}
              </fieldset>
              <Field label="Catatan kondisi / kerusakan" full><textarea className="adm-textarea" rows={3} placeholder="Tulis goresan, kerusakan, atau catatan lain" /></Field>
              <div className="adm-photos"><label className="adm-photo adm-photo--add"><Icon name="image" size={24} /><span>Foto unit</span><input type="file" accept="image/*" multiple hidden /></label></div>
            </Card>
            {mode === "kembali" && (
              <Card title="Biaya Tambahan & Keterlambatan">
                <Dl items={[["Keterlambatan", lateDays > 0 ? <span className="is-red">{lateDays} hari</span> : "Tepat waktu"]]} />
                <div className="adm-formgrid">
                  <Field label="Denda keterlambatan (Rp)"><input type="number" min={0} defaultValue={lateDays * 150000} onChange={(e) => setLate(+e.target.value)} /></Field>
                  <Field label="Biaya tambahan lain (Rp)"><input type="number" min={0} defaultValue={0} /></Field>
                </div>
                <p className="adm-note">Total tambahan (contoh): <strong>{fmtRp(late || lateDays * 150000)}</strong> — nanti otomatis tercatat di Keuangan.</p>
              </Card>
            )}
            <p className="adm-effect"><Icon name="zap" size={16} /> Dampak (nanti): {mode === "serah" ? "booking menjadi Active, unit Rented, timer sewa dimulai." : "booking menjadi Completed, unit Available setelah inspeksi, biaya tambahan masuk Keuangan."}</p>
            <div className="adm-formbar"><span style={{ flex: 1 }} /><button type="submit" className="adm-btn adm-btn--primary">{mode === "serah" ? "Konfirmasi Serah Terima" : "Konfirmasi Pengembalian"}</button></div>
          </form>
        ) : <Card><p className="adm-note">Pilih booking dari antrean.</p></Card>}
      </div>
    </>
  );
}
