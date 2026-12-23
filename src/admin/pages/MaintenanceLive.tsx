import { useCallback, useEffect, useMemo, useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, DataTable, Field, Info, Modal, Stat, useToast, type Tone } from "../ui";
import { supabase } from "../supabase";
import { fmtDate, fmtNum, fmtRp, diffDays } from "../mock";
import { fromMs } from "../../lib/rental";
import { friendly } from "../rentalRemote";

type St = "scheduled" | "in_progress" | "done" | "cancelled";
interface Rec {
  id: string; code: string; vehicle_id: string; type: string; start_date: string; end_date: string; vendor: string | null; cost: number;
  status: St; next_service_date: string | null; next_service_km: number | null; notes: string | null;
}
interface Unit { id: string; name: string; plate: string | null }
const LABEL: Record<St | "late", string> = { scheduled: "Terjadwal", in_progress: "Berlangsung", done: "Selesai", cancelled: "Dibatalkan", late: "Terlambat" };
const TONE: Record<St | "late", Tone> = { scheduled: "blue", in_progress: "amber", done: "green", cancelled: "gray", late: "red" };
interface Form { vehicle_id: string; type: string; start_date: string; end_date: string; vendor: string; cost: string; status: St; next_service_date: string; next_service_km: string; notes: string }
const blank = (vehicle_id: string, today: string): Form => ({ vehicle_id, type: "", start_date: today, end_date: today, vendor: "", cost: "", status: "scheduled", next_service_date: "", next_service_km: "", notes: "" });

/** Perawatan dari database. Jadwal terjadwal/berlangsung otomatis menahan unit di Kalender dan ditolak bila bentrok dengan booking. */
export function MaintenanceLive() {
  const toast = useToast();
  const today = fromMs(Date.now()).slice(0, 10);
  const [recs, setRecs] = useState<Rec[] | null>(null); const [units, setUnits] = useState<Unit[]>([]); const [err, setErr] = useState(false);
  const [edit, setEdit] = useState<{ id: string | null; f: Form } | null>(null); const [busy, setBusy] = useState(false); const [formErr, setFormErr] = useState("");

  const load = useCallback(async () => {
    const [r, u] = await Promise.all([
      supabase!.from("maintenance_records").select("*").order("start_date", { ascending: false }),
      supabase!.from("vehicles").select("id,name,plate").order("sort_order").order("created_at"),
    ]);
    if (r.error || u.error) return setErr(true);
    setErr(false); setRecs(r.data as Rec[]); setUnits(u.data as Unit[]);
  }, []);
  useEffect(() => { void load(); }, [load]);

  const unit = (id: string) => units.find((u) => u.id === id);
  const eff = (m: Rec): St | "late" => ((m.status === "scheduled" || m.status === "in_progress") && m.end_date < today ? "late" : m.status);
  const list = recs ?? [];
  const month = today.slice(0, 7);
  const cost = list.filter((m) => (m.status === "done" || m.status === "in_progress") && m.start_date.startsWith(month)).reduce((a, m) => a + Number(m.cost), 0);
  const count = (s: St | "late") => list.filter((m) => eff(m) === s).length;
  const upcoming = useMemo(() => list.filter((m) => m.status === "scheduled" || m.status === "in_progress").sort((a, b) => a.start_date.localeCompare(b.start_date)).slice(0, 3), [list]);
  const reminders = useMemo(() => units.map((u) => ({ u, m: list.filter((m) => m.vehicle_id === u.id && m.status === "done" && m.next_service_date).sort((a, b) => b.start_date.localeCompare(a.start_date))[0] })).filter((x) => x.m).sort((a, b) => a.m!.next_service_date!.localeCompare(b.m!.next_service_date!)).slice(0, 5), [list, units]);

  const openNew = () => { setFormErr(""); setEdit({ id: null, f: blank(units[0]?.id ?? "", today) }); };
  const openEdit = (m: Rec) => { setFormErr(""); setEdit({ id: m.id, f: { vehicle_id: m.vehicle_id, type: m.type, start_date: m.start_date, end_date: m.end_date, vendor: m.vendor ?? "", cost: String(m.cost), status: m.status, next_service_date: m.next_service_date ?? "", next_service_km: m.next_service_km == null ? "" : String(m.next_service_km), notes: m.notes ?? "" } }); };
  const setF = (k: keyof Form, v: string) => setEdit((e) => (e ? { ...e, f: { ...e.f, [k]: v } } : e));

  async function save() {
    if (!edit) return; const f = edit.f;
    if (!f.vehicle_id) return setFormErr("Pilih unit.");
    if (f.type.trim().length < 2) return setFormErr("Isi jenis perawatan.");
    if (!f.start_date || !f.end_date || f.end_date < f.start_date) return setFormErr("Tanggal selesai tidak boleh sebelum tanggal mulai.");
    const cost = f.cost === "" ? 0 : Number(f.cost); if (!Number.isFinite(cost) || cost < 0) return setFormErr("Biaya tidak valid.");
    const km = f.next_service_km === "" ? null : Number(f.next_service_km); if (km !== null && (!Number.isInteger(km) || km < 0)) return setFormErr("Km servis berikutnya tidak valid.");
    const row = { vehicle_id: f.vehicle_id, type: f.type.trim(), start_date: f.start_date, end_date: f.end_date, vendor: f.vendor.trim() || null, cost, status: f.status, next_service_date: f.next_service_date || null, next_service_km: km, notes: f.notes.trim() || null };
    setBusy(true); setFormErr("");
    const { error } = edit.id ? await supabase!.from("maintenance_records").update(row).eq("id", edit.id) : await supabase!.from("maintenance_records").insert(row);
    setBusy(false);
    if (error) return setFormErr(friendly(error.message).replace("Perubahan gagal disimpan ke server. Data dimuat ulang.", "Gagal menyimpan. Periksa isian lalu coba lagi."));
    toast(edit.id ? "Perawatan diperbarui." : "Perawatan dijadwalkan. Unit ditahan di Kalender."); setEdit(null); void load();
  }

  return (
    <>
      <PageHeader title="Perawatan" subtitle="Jadwal servis, riwayat, dan pengingat servis berikutnya." actions={<Button icon="plus" onClick={openNew} disabled={!units.length}>Jadwalkan Perawatan</Button>} />
      {err && <p className="adm-foot" role="alert">Gagal memuat data perawatan. Muat ulang halaman.</p>}
      <div className="adm-grid adm-grid--4">
        <Stat label="Berlangsung" value={String(count("in_progress"))} />
        <Stat label="Terjadwal" value={String(count("scheduled"))} />
        <Stat label="Terlambat" value={String(count("late"))} tone="red" />
        <Stat label="Biaya perawatan bulan ini" value={fmtRp(cost)} />
      </div>
      <div className="adm-grid adm-grid--main">
        <Card title="Jadwal & Riwayat Perawatan" flush>
          {recs === null && !err ? <p className="adm-sub adm-pad">Memuat…</p> : (
            <DataTable rows={list} rowKey={(m) => m.id} onRowClick={openEdit} empty="Belum ada perawatan. Klik “Jadwalkan Perawatan”." columns={[
              { key: "u", header: "Unit", render: (m) => <><strong>{unit(m.vehicle_id)?.name ?? "—"}</strong><small className="adm-sub">{unit(m.vehicle_id)?.plate ?? ""}</small></> },
              { key: "t", header: "Jenis", render: (m) => m.type },
              { key: "d", header: "Tanggal", render: (m) => m.start_date === m.end_date ? fmtDate(m.start_date) : `${fmtDate(m.start_date)} – ${fmtDate(m.end_date)}` },
              { key: "v", header: "Bengkel", render: (m) => m.vendor || "—" },
              { key: "c", header: "Biaya", align: "right", render: (m) => fmtRp(Number(m.cost)) },
              { key: "s", header: "Status", render: (m) => <Badge tone={TONE[eff(m)]}>{LABEL[eff(m)]}</Badge> },
            ]} />
          )}
        </Card>
        <div className="adm-stack">
          <Card title="Pengingat Servis Berikutnya">
            {reminders.length === 0 ? <p className="adm-sub">Isi “servis berikutnya” saat menyelesaikan perawatan agar pengingat muncul.</p> : (
              <ul className="adm-remind">{reminders.map(({ u, m }) => { const d = diffDays(today, m!.next_service_date!); return <li key={u.id}><strong>{u.name}</strong><span>{fmtDate(m!.next_service_date!)}{m!.next_service_km ? ` atau ${fmtNum(m!.next_service_km)} km` : ""}</span><em className={d < 0 ? "is-red" : ""}>{d < 0 ? `Terlambat ${-d} hari` : `${d} hari lagi`}</em></li>; })}</ul>
            )}
          </Card>
          <Card title="Akan Datang">
            {upcoming.length === 0 ? <p className="adm-sub">Tidak ada jadwal.</p> : <ul className="adm-remind">{upcoming.map((m) => <li key={m.id}><strong>{unit(m.vehicle_id)?.plate ?? unit(m.vehicle_id)?.name}</strong><span>{m.type}</span><em>{fmtDate(m.start_date)}</em></li>)}</ul>}
          </Card>
        </div>
      </div>
      {edit && (
        <Modal title={edit.id ? "Ubah Perawatan" : "Jadwalkan Perawatan"} onClose={() => setEdit(null)} footer={<><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button disabled={busy} onClick={save}>Simpan</Button></>}>
          <div className="adm-formgrid">
            <Field label="Unit"><select value={edit.f.vehicle_id} onChange={(e) => setF("vehicle_id", e.target.value)}>{units.map((u) => <option key={u.id} value={u.id}>{u.name}{u.plate ? ` · ${u.plate}` : ""}</option>)}</select></Field>
            <Field label="Jenis perawatan"><input value={edit.f.type} onChange={(e) => setF("type", e.target.value)} placeholder="mis. Ganti oli" maxLength={100} /></Field>
            <Field label="Tanggal mulai"><input type="date" value={edit.f.start_date} onChange={(e) => setF("start_date", e.target.value)} /></Field>
            <Field label="Tanggal selesai"><input type="date" min={edit.f.start_date} value={edit.f.end_date} onChange={(e) => setF("end_date", e.target.value)} /></Field>
            <Field label="Bengkel"><input value={edit.f.vendor} onChange={(e) => setF("vendor", e.target.value)} maxLength={100} /></Field>
            <Field label="Biaya (Rp)"><input type="number" min={0} value={edit.f.cost} onChange={(e) => setF("cost", e.target.value)} /></Field>
            <Field label="Status"><select value={edit.f.status} onChange={(e) => setF("status", e.target.value)}>{(["scheduled", "in_progress", "done", "cancelled"] as St[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></Field>
            <Field label="Servis berikutnya (tanggal)"><input type="date" value={edit.f.next_service_date} onChange={(e) => setF("next_service_date", e.target.value)} /></Field>
            <Field label="Servis berikutnya (km)"><input type="number" min={0} value={edit.f.next_service_km} onChange={(e) => setF("next_service_km", e.target.value)} /></Field>
            <Field label="Catatan" full><textarea className="adm-textarea" rows={2} maxLength={1000} value={edit.f.notes} onChange={(e) => setF("notes", e.target.value)} /></Field>
          </div>
          {formErr && <p className="field__error" role="alert">{formErr}</p>}
          <Info text="Perawatan berstatus Terjadwal/Berlangsung menahan unit (seluruh hari) di Kalender dan ditolak bila bentrok dengan booking. Pilih Selesai atau Dibatalkan untuk melepas unit." />
        </Modal>
      )}
    </>
  );
}
