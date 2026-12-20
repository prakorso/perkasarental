import { useMemo, useState, type ReactNode } from "react";
import { PageHeader } from "../Shell";
import { Badge, BookingBadge, Button, Card, DataTable, Dl, Field, Modal, PayBadge, Search, Tabs, Toolbar, useToast, DEMO } from "../ui";
import { navigate, Link } from "../router";
import { BOOKING_STATUSES, bookings, bookingById, customerById, customers, fmtDate, fmtRp, nights, vehicleById, vehicles, type BookingStatus } from "../mock";
import { Icon } from "../../components/Icon";
import { LiveInquiries } from "../LiveInquiries";
import { RentalDetailModal, StatusBadge, copyDetailLink, detailLink, rentalTotal, unitName } from "../RentalForms";
import { useRentalState } from "../rentalStore";
import { STATUS_LABEL, tabOf, type ListTab } from "../../lib/rental";
import { flowDb } from "../../lib/api";

type Row = {
  key: string; code: string; name: string; wa: string; unit: string; unitSub?: string; start: string; end: string; schedule: string;
  src: ReactNode; amount: number; pay: ReactNode; status: ReactNode; statusText: string; tab: ListTab; vehicleId: string; badge?: string; open: () => void;
};
const TAB_HELP: Record<ListTab, string> = {
  inquiry: "Permintaan yang belum disetujui. Belum menjadi booking.",
  booking: "Sudah disetujui admin dan sedang berjalan, dari konfirmasi sampai unit kembali.",
  selesai: "Booking yang sudah selesai atau dibatalkan.",
};
const mockTab = (s: BookingStatus): ListTab => (s === "Completed" || s === "Cancelled" ? "selesai" : s === "New Inquiry" || s === "Under Review" || s === "Quoted" || s === "Waiting Payment" ? "inquiry" : "booking");

export function Bookings() {
  const toast = useToast();
  const { rentals, customers: rcust } = useRentalState();
  const [openRental, setOpenRental] = useState<string | null>(null);
  const [view, setView] = useState<ListTab>("inquiry");
  const [q, setQ] = useState(""); const [status, setStatus] = useState(""); const [veh, setVeh] = useState("");
  const [from, setFrom] = useState(""); const [to, setTo] = useState("");
  const [modal, setModal] = useState(false);

  const all: Row[] = useMemo(() => {
    const demo: Row[] = bookings.map((b) => ({
      key: b.id, code: b.id, name: customerById(b.customerId)?.name ?? "", wa: customerById(b.customerId)?.wa ?? "", unit: vehicleById(b.vehicleId)?.name ?? "",
      start: b.start, end: b.end, schedule: `${fmtDate(b.start)} – ${fmtDate(b.end)}`, src: <span className="adm-sub">—</span>, amount: b.value, pay: <PayBadge s={b.payment} />,
      status: <BookingBadge s={b.status} />, statusText: b.status, tab: mockTab(b.status), vehicleId: b.vehicleId, open: () => navigate(`/admin/booking/${b.id}`),
    }));
    const live: Row[] = rentals.map((r) => {
      const c = rcust.find((x) => x.id === r.customerId);
      return {
        key: r.id, code: r.code, name: c?.name ?? "", wa: `${c?.code ?? ""} · ${c?.whatsapp ?? ""}`, unit: unitName(r), unitSub: r.requestedVehicle && r.requestedVehicle !== unitName(r) ? `Diminta: ${r.requestedVehicle}` : undefined,
        start: r.startAt.slice(0, 10), end: r.endAt.slice(0, 10), schedule: `${fmtDate(r.startAt.slice(0, 10))} ${r.startAt.slice(11)} – ${fmtDate(r.endAt.slice(0, 10))}`, amount: rentalTotal(r) + (r.deliveryFee ?? 0),
        pay: <Badge>Bayar saat serah-terima</Badge>, status: <StatusBadge s={r.status} />, statusText: STATUS_LABEL[r.status], tab: tabOf(r.status), vehicleId: r.vehicleId,
        src: (
          <>
            <Badge tone={r.source === "website" ? "blue" : "gray"}>{r.source === "website" ? "Form website" : r.source === "form" ? "Form detail langsung" : "Input admin"}</Badge>
            <small className="adm-sub">{r.docs ? "Dokumen sudah masuk" : "Menunggu dokumen"}</small>
            {!r.docs && r.status !== "cancelled" && r.status !== "completed" && (
              <span style={{ display: "flex", gap: 6, marginTop: 6 }}>
                <Button variant="outline" onClick={async (e) => { e.stopPropagation(); toast(await copyDetailLink(r, c?.name ?? "", "link")); }}>Salin link</Button>
                <Button variant="ghost" onClick={(e) => { e.stopPropagation(); window.open(detailLink(r), "_blank"); }}>Buka</Button>
              </span>)}
          </>),
        badge: r.docs && r.status === "new_inquiry" ? "Dokumen masuk, perlu review" : undefined, open: () => setOpenRental(r.id),
      };
    });
    return [...live, ...demo];
  }, [rentals, rcust]);

  const inTab = all.filter((r) => r.tab === view);
  const rows = inTab.filter((r) => {
    if (status && r.statusText !== status) return false;
    if (veh && r.vehicleId !== veh) return false;
    if (from && r.end < from) return false;
    if (to && r.start > to) return false;
    return !q || r.name.toLowerCase().includes(q.toLowerCase()) || r.code.toLowerCase().includes(q.toLowerCase());
  });
  const statusOpts = [...new Set(inTab.map((r) => r.statusText))];
  const count = (t: ListTab) => all.filter((r) => r.tab === t).length;
  const reset = () => { setQ(""); setStatus(""); setVeh(""); setFrom(""); setTo(""); };
  const openR = rentals.find((r) => r.id === openRental);

  return (
    <>
      <PageHeader title="Inquiry & Booking" subtitle="Dari permintaan masuk sampai sewa selesai, dalam satu daftar."
        actions={<><Button variant="outline" onClick={async () => { const u = `${location.origin}/form-sewa`; try { await navigator.clipboard.writeText(u); toast("Link form detail disalin."); } catch { toast(u); } }}>Salin link form detail</Button><Button icon="plus" onClick={() => setModal(true)}>Tambah Booking Manual</Button></>} />
      {flowDb && view === "inquiry" && <LiveInquiries />}
      <Card flush>
        <div className="adm-pad">
          <Tabs label="Tahap" value={view} onChange={(v) => { setView(v); setStatus(""); }} tabs={[
            { id: "inquiry", label: `Inquiry (${count("inquiry")})` }, { id: "booking", label: `Booking (${count("booking")})` }, { id: "selesai", label: `Selesai (${count("selesai")})` },
          ]} />
          <p className="adm-sub" style={{ margin: "8px 0 0" }}>{TAB_HELP[view]}</p>
          <Toolbar>
            <Search value={q} onChange={setQ} placeholder="Cari pelanggan atau ID" />
            <Field label="Status"><select value={status} onChange={(e) => setStatus(e.target.value)}><option value="">Semua status</option>{statusOpts.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Kendaraan"><select value={veh} onChange={(e) => setVeh(e.target.value)}><option value="">Semua unit</option>{vehicles.map((v) => <option key={v.id} value={v.id}>{v.name}</option>)}</select></Field>
            <Field label="Dari tanggal"><input type="date" value={from} onChange={(e) => setFrom(e.target.value)} /></Field>
            <Field label="Sampai tanggal"><input type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} /></Field>
            <Button variant="ghost" onClick={reset}>Reset</Button>
          </Toolbar>
        </div>
        <DataTable rows={rows} rowKey={(r) => r.key} onRowClick={(r) => r.open()} empty="Tidak ada data yang cocok dengan filter." columns={[
          { key: "id", header: "ID", render: (r) => <strong>{r.code}</strong> },
          { key: "c", header: "Pelanggan", render: (r) => <><strong>{r.name}</strong><small className="adm-sub">{r.wa}</small></> },
          { key: "v", header: "Unit", render: (r) => <>{r.unit || "— Belum dipilih —"}{r.unitSub && <small className="adm-sub">{r.unitSub}</small>}</> },
          { key: "src", header: "Sumber", render: (r) => r.src },
          { key: "d", header: "Jadwal", render: (r) => r.schedule },
          { key: "n", header: view === "inquiry" ? "Estimasi" : "Nilai", align: "right", render: (r) => fmtRp(r.amount) },
          { key: "p", header: "Pembayaran", render: (r) => r.pay },
          { key: "s", header: "Status", render: (r) => <>{r.status}{r.badge && <small className="adm-sub is-red">{r.badge}</small>}</> },
        ]} />
      </Card>
      {openR && <RentalDetailModal r={openR} onClose={() => setOpenRental(null)} />}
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
