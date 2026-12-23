import { useCallback, useEffect, useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, DataTable, Dl, Field, Modal, Search, Toolbar, useToast, type Tone } from "../ui";
import { supabase } from "../supabase";
import { useRentalState } from "../rentalStore";
import { StatusBadge, unitName } from "../RentalForms";
import { revenueOf } from "./DashboardLive";
import { fmtRp } from "../mock";
import { navigate } from "../router";

type CStatus = "baru" | "aktif" | "vip" | "perlu_perhatian";
interface Cust { id: string; code: string; name: string; whatsapp: string; email: string | null; status: CStatus; notes: string | null; created_at: string }
const LABEL: Record<CStatus, string> = { baru: "Baru", aktif: "Aktif", vip: "VIP", perlu_perhatian: "Perlu Perhatian" };
const TONE: Record<CStatus, Tone> = { baru: "blue", aktif: "green", vip: "dark", perlu_perhatian: "red" };
const date = (ts: string) => new Date(ts).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Jakarta" });

/** Pelanggan dari database. Nama/WhatsApp dibuat dari form/permintaan dan tidak diubah di sini; status dan catatan internal bisa diedit. */
export function CustomersLive() {
  const toast = useToast();
  const { rentals } = useRentalState();
  const [list, setList] = useState<Cust[] | null>(null); const [err, setErr] = useState(false);
  const [q, setQ] = useState(""); const [sel, setSel] = useState<Cust | null>(null);
  const [notes, setNotes] = useState(""); const [status, setStatus] = useState<CStatus>("baru"); const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const { data, error } = await supabase!.from("customers").select("id,code,name,whatsapp,email,status,notes,created_at").order("created_at", { ascending: false });
    if (error) return setErr(true);
    setErr(false); setList(data as Cust[]);
  }, []);
  useEffect(() => { void load(); }, [load]);
  const open = (c: Cust) => { setSel(c); setNotes(c.notes ?? ""); setStatus(c.status); };

  const mine = (c: Cust) => rentals.filter((r) => r.customerId === c.id);
  const total = (c: Cust) => mine(c).filter((r) => !!r.returnedAt && (r.status === "returned" || r.status === "completed")).reduce((s, r) => s + revenueOf(r), 0);
  const rows = (list ?? []).filter((c) => !q || `${c.code} ${c.name} ${c.whatsapp} ${c.email ?? ""}`.toLowerCase().includes(q.toLowerCase()));

  async function save() {
    if (!sel) return;
    setBusy(true);
    const { error } = await supabase!.from("customers").update({ notes: notes.trim() || null, status }).eq("id", sel.id);
    setBusy(false);
    if (error) return toast("Gagal menyimpan. Coba lagi.");
    toast("Tersimpan."); setSel(null); void load();
  }

  return (
    <>
      <PageHeader title="Pelanggan" subtitle="Database pelanggan dan riwayat sewanya." />
      {err && <p className="adm-foot" role="alert">Gagal memuat pelanggan dari server. Muat ulang halaman.</p>}
      <Card flush>
        <div className="adm-pad"><Toolbar><Search value={q} onChange={setQ} placeholder="Cari kode, nama, WhatsApp, atau email" /></Toolbar></div>
        {list === null && !err ? <p className="adm-sub adm-pad">Memuat…</p> : (
          <DataTable rows={rows} rowKey={(c) => c.id} onRowClick={open} empty="Belum ada pelanggan. Pelanggan muncul otomatis saat ada permintaan sewa." columns={[
            { key: "k", header: "Kode", render: (c) => <strong>{c.code}</strong> },
            { key: "n", header: "Nama", render: (c) => c.name }, { key: "w", header: "WhatsApp", render: (c) => c.whatsapp },
            { key: "r", header: "Jumlah Sewa", align: "right", render: (c) => mine(c).filter((r) => r.status !== "cancelled").length },
            { key: "t", header: "Total Sewa (estimasi)", align: "right", render: (c) => fmtRp(total(c)) },
            { key: "s", header: "Status", render: (c) => <Badge tone={TONE[c.status]}>{LABEL[c.status]}</Badge> },
          ]} />
        )}
      </Card>
      {sel && (
        <Modal title={`${sel.name} · ${sel.code}`} onClose={() => setSel(null)} footer={<><Button variant="outline" onClick={() => setSel(null)}>Tutup</Button><Button disabled={busy} onClick={save}>Simpan</Button></>}>
          <Dl items={[["WhatsApp", sel.whatsapp], ["Email", sel.email || "—"], ["Terdaftar", date(sel.created_at)], ["Total sewa (estimasi)", fmtRp(total(sel))]]} />
          <Field label="Status pelanggan"><select value={status} onChange={(e) => setStatus(e.target.value as CStatus)}>{(Object.keys(LABEL) as CStatus[]).map((s) => <option key={s} value={s}>{LABEL[s]}</option>)}</select></Field>
          <label className="adm-field adm-field--full"><span>Catatan internal</span><textarea className="adm-textarea" rows={3} maxLength={2000} value={notes} onChange={(e) => setNotes(e.target.value)} /></label>
          <h3 className="adm-h3">Riwayat sewa</h3>
          {mine(sel).length === 0 ? <p className="adm-note">Belum ada.</p> : (
            <ul className="adm-timeline">{mine(sel).map((r) => <li key={r.id}><time>{r.startAt.slice(0, 10)}</time><button type="button" className="adm-link" onClick={() => navigate("/admin/booking")}>{r.code}</button> · {unitName(r)} <StatusBadge s={r.status} /></li>)}</ul>
          )}
        </Modal>
      )}
    </>
  );
}
