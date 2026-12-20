import { useMemo, useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, BookingBadge, Button, Card, DataTable, Dl, Field, Modal, PayBadge, Search, Tabs, Toolbar, useToast, DEMO } from "../ui";
import { navigate, Link } from "../router";
import { BOOKING_STATUSES, INQUIRY_STATUSES, bookings, bookingById, customerById, customers, fmtDate, fmtRp, nights, vehicleById, vehicles, type BookingStatus } from "../mock";
import { Icon } from "../../components/Icon";
import { LiveInquiries } from "../LiveInquiries";
import { RentalForms } from "../RentalForms";
import { backendConfigured } from "../supabase";

type View = "booking" | "inquiry";

export function Bookings() {
  const toast = useToast();
  const [view, setView] = useState<View>("booking");
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [veh, setVeh] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [modal, setModal] = useState(false);

  const rows = useMemo(() => bookings.filter((b) => {
    const isInq = INQUIRY_STATUSES.includes(b.status);
    if (view === "inquiry" ? !isInq : isInq) return false;
    if (status && b.status !== status) return false;
    if (veh && b.vehicleId !== veh) return false;
    if (from && b.end < from) return false;
    if (to && b.start > to) return false;
    const name = customerById(b.customerId)?.name.toLowerCase() ?? "";
    return !q || name.includes(q.toLowerCase()) || b.id.toLowerCase().includes(q.toLowerCase());
  }), [view, q, status, veh, from, to]);
  const statusOpts = BOOKING_STATUSES.filter((s) => (view === "inquiry") === INQUIRY_STATUSES.includes(s));
  const reset = () => { setQ(""); setStatus(""); setVeh(""); setFrom(""); setTo(""); };

  return (
    <>
      <PageHeader title="Inquiry & Booking" subtitle="Kelola permintaan sewa dari website hingga booking selesai."
        actions={<><Button variant="outline" onClick={async () => { const u = `${location.origin}/form-sewa`; try { await navigator.clipboard.writeText(u); toast("Link form detail disalin."); } catch { toast(u); } }}>Salin link form detail</Button><Button icon="plus" onClick={() => setModal(true)}>Tambah Booking Manual</Button></>} />
      {backendConfigured && view === "inquiry" && <LiveInquiries />}
      <RentalForms />
      <Card flush>
        <div className="adm-pad">
          <Tabs label="Jenis daftar" value={view} onChange={(v) => { setView(v); setStatus(""); }} tabs={[
            { id: "booking", label: `Booking (${bookings.filter((b) => !INQUIRY_STATUSES.includes(b.status)).length})` },
            { id: "inquiry", label: `Inquiry (${bookings.filter((b) => INQUIRY_STATUSES.includes(b.status)).length})` },
          ]} />
          <Toolbar>
            <Search value={q} onChange={setQ} placeholder="Cari pelanggan atau ID" />
            <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua status</option>{statusOpts.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Kendaraan"><select value={veh} onChange={(e) => setVeh(e.target.value)}><option value="">Semua unit</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
            <Field label="Dari tanggal"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="Sampai tanggal"><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
            <Button variant="ghost" onClick={reset}>Reset</Button>
          </Toolbar>
        </div>
        <DataTable rows={rows} rowKey={(b) => b.id} onRowClick={(b) => navigate(`/admin/booking/${b.id}`)} empty="Tidak ada data yang cocok dengan filter." columns={[
          { key: "id", header: "ID", render: (b) => <strong>{b.id}</strong> },
          { key: "c", header: "Pelanggan", render: (b) => <><strong>{customerById(b.customerId)?.name}</strong><small className="adm-sub">{customerById(b.customerId)?.wa}</small></> },
          { key: "v", header: "Unit", render: (b) => vehicleById(b.vehicleId)?.name },
          { key: "d", header: "Tanggal", render: (b) => `${fmtDate(b.start)} – ${fmtDate(b.end)}` },
          { key: "dr", header: "Layanan", render: (b) => (b.driver ? "Dengan Sopir" : "Self-drive") },
          { key: "n", header: view === "inquiry" ? "Estimasi" : "Nilai", align: "right", render: (b) => fmtRp(b.value) },
          { key: "p", header: "Pembayaran", render: (b) => <PayBadge s={b.payment} /> },
          { key: "s", header: "Status", render: (b) => <BookingBadge s={b.status} /> },
        ]} />
      </Card>
      <p className="adm-foot"><Icon name="check" size={14} /> Sesuai keputusan produk: inquiry/quoted tidak memblokir ketersediaan; hanya Waiting Payment (hold) dan Confirmed ke atas yang muncul di kalender.</p>
      {modal && (
        <Modal title="Tambah Booking Manual" onClose={() => setModal(false)} footer={<><Button variant="outline" onClick={() => setModal(false)}>Batal</Button><Button onClick={() => { setModal(false); toast(DEMO); }}>Simpan</Button></>}>
          <div className="adm-formgrid">
            <Field label="Pelanggan"><select>{customers.map((c) => <option key={c.id}>{c.name}</option>)}</select></Field>
            <Field label="Unit"><select>{vehicles.filter((v) => v.status !== "Inactive").map((v) => <option key={v.id}>{v.name}</option>)}</select></Field>
            <Field label="Tanggal mulai"><input type="date" /></Field>
            <Field label="Tanggal selesai"><input type="date" /></Field>
            <Field label="Layanan"><select><option>Self-drive</option><option>Dengan Sopir</option></select></Field>
            <Field label="Nilai booking (Rp)"><input type="number" min={0} placeholder="0" /></Field>
          </div>
        </Modal>
      )}
    </>
  );
}

const FLOW: BookingStatus[] = ["New Inquiry", "Under Review", "Quoted", "Waiting Payment", "Confirmed", "Active", "Completed"];
const effects: Partial<Record<BookingStatus, string>> = {
  "Waiting Payment": "Unit ditahan sementara (hold) di kalender.",
  Confirmed: "Muncul di Kalender Unit · unit menjadi Reserved · pelanggan tertaut ke booking.",
  Active: "Dibuat lewat Serah Terima · unit menjadi Rented · timer sewa dimulai.",
  Completed: "Dibuat lewat Pengembalian · unit Available setelah inspeksi · biaya tambahan masuk Keuangan.",
};

export function BookingDetail({ id }: { id: string }) {
  const toast = useToast();
  const b = bookingById(id);
  const [notes, setNotes] = useState(b?.notes ?? "");
  const [next, setNext] = useState<BookingStatus | "">("");
  if (!b) return <><PageHeader title="Booking tidak ditemukan" back={{ to: "/admin/booking", label: "Kembali ke daftar" }} /><Card>ID {id} tidak ada pada data contoh.</Card></>;
  const c = customerById(b.customerId), v = vehicleById(b.vehicleId);
  const idx = FLOW.indexOf(b.status);
  const terminal = b.status === "Cancelled" || b.status === "Overdue";
  return (
    <>
      <PageHeader title={`Booking ${b.id}`} subtitle={`${c?.name} · ${v?.name}`} back={{ to: "/admin/booking", label: "Inquiry & Booking" }}
        actions={<><BookingBadge s={b.status} /><PayBadge s={b.payment} /></>} />
      <Card title="Alur Status">
        <ol className="adm-steps">
          {FLOW.map((s, i) => <li key={s} className={!terminal && i < idx ? "is-done" : !terminal && i === idx ? "is-now" : ""}><span>{!terminal && i < idx ? <Icon name="check" size={14} stroke={2.4} /> : i + 1}</span>{s}</li>)}
        </ol>
        {terminal && <p className="adm-note"><BookingBadge s={b.status} /> Booking ini berstatus di luar alur normal.</p>}
      </Card>
      <div className="adm-grid adm-grid--detail">
        <div className="adm-stack">
          <Card title="Informasi Pelanggan" action={<Link className="adm-link" to="/admin/pelanggan">Lihat pelanggan</Link>}>
            <Dl items={[["Nama", c?.name], ["WhatsApp", c?.wa], ["Email", c?.email || "—"], ["Sumber", b.source]]} />
          </Card>
          <Card title="Unit & Jadwal">
            <Dl items={[["Unit", <Link className="adm-link" to={`/admin/unit/${v?.id}`}>{v?.name} · {v?.plate}</Link>], ["Mulai", fmtDate(b.start)], ["Selesai", fmtDate(b.end)], ["Durasi", `${nights(b)} hari`], ["Layanan", b.driver ? "Dengan Sopir" : "Tanpa Sopir (Self-drive)"]]} />
          </Card>
          <Card title="Catatan Admin">
            <textarea className="adm-textarea" rows={4} value={notes} onChange={(e) => setNotes(e.target.value)} aria-label="Catatan admin" />
            <div className="adm-right"><Button variant="outline" onClick={() => toast(DEMO)}>Simpan Catatan</Button></div>
          </Card>
        </div>
        <div className="adm-stack">
          <Card title="Nilai & Pembayaran">
            <Dl items={[["Nilai booking", <strong>{fmtRp(b.value)}</strong>], ["Status pembayaran", <PayBadge s={b.payment} />], ["Dibuat", fmtDate(b.created)]]} />
            <Button variant="outline" icon="receipt" onClick={() => navigate("/admin/keuangan/transaksi")}>Lihat transaksi</Button>
          </Card>
          <Card title="Ubah Status">
            <Field label="Status berikutnya"><select value={next} onChange={(e) => setNext(e.target.value as BookingStatus)}><option value="">Pilih status…</option>{BOOKING_STATUSES.filter((s) => s !== b.status).map((s) => <option key={s}>{s}</option>)}</select></Field>
            {next && effects[next] && <p className="adm-effect"><Badge tone="blue">Dampak (nanti)</Badge> {effects[next]}</p>}
            <Button disabled={!next} onClick={() => toast(DEMO)}>Terapkan Status</Button>
          </Card>
        </div>
      </div>
    </>
  );
}
