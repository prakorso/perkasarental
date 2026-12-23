import { useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, DataTable, Field, Kpi, Modal, Tabs, useToast, DEMO } from "../ui";
import { BarChart, Donut } from "../charts";
import { Link, navigate } from "../router";
import { flowDb } from "../../lib/api";
import { FinanceLive } from "./FinanceLive";
import { EXPENSE_CATEGORIES, TODAY, expenseBreakdown, expenses, fmtDate, fmtJt, fmtRp, monthly, transactions, vehicleById, vehicles } from "../mock";

type FTab = "transaksi" | "laporan" | "biaya";
const TABS: { id: FTab; label: string }[] = [{ id: "transaksi", label: "Transaksi" }, { id: "laporan", label: "Laporan Keuangan" }, { id: "biaya", label: "Biaya Operasional" }];
const titles: Record<FTab, [string, string]> = {
  transaksi: ["Transaksi", "Pembayaran sewa, deposit, refund, dan biaya tambahan."],
  laporan: ["Laporan Keuangan", "Performa keuangan rental per bulan."],
  biaya: ["Biaya Operasional", "Pengeluaran yang terkait operasional rental."],
};

export function Finance({ tab }: { tab: FTab }) {
  const [t0, t1] = titles[tab];
  return (
    <>
      <PageHeader title={t0} subtitle={t1} />
      <Tabs label="Bagian keuangan" value={tab} onChange={(t) => navigate(`/admin/keuangan/${t}`)} tabs={TABS} />
      {flowDb ? <FinanceLive tab={tab} /> : <>
        {tab === "transaksi" && <Transactions />}
        {tab === "laporan" && <Reports />}
        {tab === "biaya" && <Expenses />}
      </>}
    </>
  );
}

function Transactions() {
  const toast = useToast();
  const [type, setType] = useState("");
  const rows = transactions.filter((t) => !type || t.type === type);
  const inc = transactions.filter((t) => t.amount > 0).reduce((a, t) => a + t.amount, 0);
  const pending = transactions.filter((t) => t.verified !== "Terverifikasi").length;
  return (
    <>
      <div className="adm-grid adm-grid--3">
        <div className="adm-stat"><span>Total masuk (contoh)</span><strong>{fmtRp(inc)}</strong></div>
        <div className="adm-stat"><span>Refund</span><strong>{fmtRp(-transactions.filter((t) => t.amount < 0).reduce((a, t) => a + t.amount, 0))}</strong></div>
        <div className="adm-stat"><span>Menunggu verifikasi</span><strong className={pending ? "is-red" : ""}>{pending}</strong></div>
      </div>
      <Card flush>
        <div className="adm-pad"><Field label="Jenis"><select value={type} onChange={(e) => setType(e.target.value)}><option value="">Semua jenis</option>{["Pembayaran Sewa", "Deposit", "Refund", "Biaya Tambahan"].map((s) => <option key={s}>{s}</option>)}</select></Field></div>
        <DataTable rows={rows} rowKey={(t) => t.id} columns={[
          { key: "i", header: "ID", render: (t) => <strong>{t.id}</strong> }, { key: "d", header: "Tanggal", render: (t) => fmtDate(t.date) },
          { key: "b", header: "Booking", render: (t) => <Link className="adm-link" to={`/admin/booking/${t.bookingId}`}>{t.bookingId}</Link> },
          { key: "t", header: "Jenis", render: (t) => t.type }, { key: "m", header: "Metode", render: (t) => t.method },
          { key: "a", header: "Jumlah", align: "right", render: (t) => <span className={t.amount < 0 ? "is-red" : ""}>{fmtRp(t.amount)}</span> },
          { key: "v", header: "Verifikasi", render: (t) => t.verified === "Terverifikasi" ? <Badge tone="green">Terverifikasi</Badge> : <Button variant="outline" onClick={() => toast(DEMO)}>Verifikasi</Button> },
        ]} />
      </Card>
    </>
  );
}

function Reports() {
  const i = 5, rev = monthly.revenue[i], exp = monthly.expense[i];
  return (
    <>
      <div className="adm-grid adm-grid--4">
        <Kpi icon="wallet" label="Pendapatan Rental" value={fmtJt(rev)} delta={12.4} />
        <Kpi icon="receipt" label="Biaya Operasional" value={fmtJt(exp)} delta={-14.3} />
        <Kpi icon="chart" label="Laba Kotor" value={fmtJt(rev - exp)} delta={21.1} />
        <Kpi icon="car" label="Margin Kotor" value={`${Math.round(((rev - exp) / rev) * 100)}%`} />
      </div>
      <div className="adm-grid adm-grid--main">
        <Card title="Kinerja Bulanan"><BarChart label="Pendapatan dan biaya 6 bulan" labels={monthly.labels} format={(n) => `${Math.round(n / 1e6)} jt`} series={[{ name: "Pendapatan", color: "#e2010f", values: monthly.revenue }, { name: "Biaya", color: "#171717", values: monthly.expense }]} /></Card>
        <Card title="Komposisi Biaya (Jan)"><Donut center={fmtJt(expenseBreakdown.reduce((a, e) => a + e.value, 0))} sub="Total biaya" data={expenseBreakdown.map((e, k) => ({ label: e.label, value: e.value, color: ["#e2010f", "#ee8d93", "#171717", "#8a8c90", "#cfd0d3"][k] }))} /></Card>
      </div>
      <Card title="Rincian Jan 2027" flush>
        <DataTable rows={[
          { k: "Pendapatan rental", v: rev }, { k: "Biaya driver", v: -1050000 }, { k: "Biaya perawatan", v: -8000000 }, { k: "Biaya lainnya", v: -(exp - 9050000) }, { k: "Laba kotor", v: rev - exp },
        ]} rowKey={(r) => r.k} columns={[{ key: "k", header: "Pos", render: (r) => r.k }, { key: "v", header: "Jumlah", align: "right", render: (r) => <strong className={r.v < 0 ? "" : ""}>{fmtRp(r.v)}</strong> }]} />
      </Card>
      <p className="adm-foot">Angka contoh, bukan hasil perhitungan dari data transaksi. Struktur laporan dirancang khusus bisnis rental.</p>
    </>
  );
}

function Expenses() {
  const toast = useToast();
  const [modal, setModal] = useState(false); const [cat, setCat] = useState("");
  const rows = expenses.filter((e) => !cat || e.category === cat);
  return (
    <>
      <Card flush>
        <div className="adm-pad adm-between">
          <Field label="Kategori"><select value={cat} onChange={(e) => setCat(e.target.value)}><option value="">Semua kategori</option>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Button icon="plus" onClick={() => setModal(true)}>Catat Biaya</Button>
        </div>
        <DataTable rows={rows} rowKey={(e) => e.id} columns={[
          { key: "d", header: "Tanggal", render: (e) => fmtDate(e.date) }, { key: "c", header: "Kategori", render: (e) => <Badge>{e.category}</Badge> },
          { key: "v", header: "Unit terkait", render: (e) => vehicleById(e.vehicleId)?.plate ?? "—" }, { key: "m", header: "Metode", render: (e) => e.method },
          { key: "n", header: "Catatan", render: (e) => e.notes || "—" }, { key: "a", header: "Jumlah", align: "right", render: (e) => fmtRp(e.amount) },
        ]} />
      </Card>
      {modal && <Modal title="Catat Biaya Operasional" onClose={() => setModal(false)} footer={<><Button variant="outline" onClick={() => setModal(false)}>Batal</Button><Button onClick={() => { setModal(false); toast(DEMO); }}>Simpan</Button></>}>
        <div className="adm-formgrid">
          <Field label="Tanggal"><input type="date" defaultValue={TODAY} /></Field>
          <Field label="Kategori"><select>{EXPENSE_CATEGORIES.map((c) => <option key={c}>{c}</option>)}</select></Field>
          <Field label="Jumlah (Rp)"><input type="number" min={0} /></Field>
          <Field label="Metode pembayaran"><select><option>Tunai</option><option>Transfer BCA</option><option>QRIS</option></select></Field>
          <Field label="Unit terkait (opsional)" full><select><option value="">— Tidak terkait unit —</option>{vehicles.map((v) => <option key={v.id}>{v.name} · {v.plate}</option>)}</select></Field>
          <Field label="Catatan" full><textarea className="adm-textarea" rows={2} /></Field>
        </div>
      </Modal>}
    </>
  );
}
