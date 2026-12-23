import { useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, BookingBadge, Button, Card, DataTable, Dl, Modal, Search, Toolbar, type Tone, useToast, DEMO } from "../ui";
import { bookings, customers, fmtDate, fmtRp, vehicleById, type Customer } from "../mock";
import { navigate } from "../router";
import { flowDb } from "../../lib/api";
import { CustomersLive } from "./CustomersLive";

const tone: Record<Customer["status"], Tone> = { Baru: "blue", Aktif: "green", VIP: "dark", "Perlu Perhatian": "red" };
const total = (c: Customer) => bookings.filter((b) => b.customerId === c.id && b.payment !== "Belum Bayar" && b.status !== "Cancelled").reduce((a, b) => a + b.value, 0);

export function Customers() { return flowDb ? <CustomersLive /> : <CustomersDemo />; }

function CustomersDemo() {
  const toast = useToast();
  const [q, setQ] = useState(""); const [sel, setSel] = useState<Customer | null>(null);
  const rows = customers.filter((c) => !q || `${c.name} ${c.wa} ${c.email}`.toLowerCase().includes(q.toLowerCase()));
  const hist = sel ? bookings.filter((b) => b.customerId === sel.id) : [];
  return (
    <>
      <PageHeader title="Pelanggan" subtitle="Database pelanggan dan riwayat sewanya." />
      <Card flush>
        <div className="adm-pad"><Toolbar><Search value={q} onChange={setQ} placeholder="Cari nama, WhatsApp, atau email" /></Toolbar></div>
        <DataTable rows={rows} rowKey={(c) => c.id} onRowClick={setSel} columns={[
          { key: "n", header: "Nama", render: (c) => <strong>{c.name}</strong> }, { key: "w", header: "WhatsApp", render: (c) => c.wa },
          { key: "e", header: "Email", render: (c) => c.email || "—" },
          { key: "r", header: "Jumlah Sewa", align: "right", render: (c) => bookings.filter((b) => b.customerId === c.id).length },
          { key: "t", header: "Total Transaksi", align: "right", render: (c) => fmtRp(total(c)) },
          { key: "s", header: "Status", render: (c) => <Badge tone={tone[c.status]}>{c.status}</Badge> },
        ]} />
      </Card>
      {sel && (
        <Modal title={sel.name} onClose={() => setSel(null)} footer={<><Button variant="outline" onClick={() => setSel(null)}>Tutup</Button><Button onClick={() => { toast(DEMO); setSel(null); }}>Simpan Catatan</Button></>}>
          <Dl items={[["WhatsApp", sel.wa], ["Email", sel.email || "—"], ["Status", <Badge tone={tone[sel.status]}>{sel.status}</Badge>], ["Terdaftar", fmtDate(sel.joined)], ["Total transaksi", fmtRp(total(sel))]]} />
          <label className="adm-field adm-field--full"><span>Catatan internal</span><textarea className="adm-textarea" rows={3} defaultValue={sel.notes} /></label>
          <h3 className="adm-h3">Riwayat sewa</h3>
          {hist.length === 0 ? <p className="adm-note">Belum ada.</p> : <ul className="adm-timeline">{hist.map((b) => <li key={b.id}><time>{fmtDate(b.start)}</time><button type="button" className="adm-link" onClick={() => navigate(`/admin/booking/${b.id}`)}>{b.id}</button> · {vehicleById(b.vehicleId)?.name} <BookingBadge s={b.status} /></li>)}</ul>}
        </Modal>
      )}
    </>
  );
}
