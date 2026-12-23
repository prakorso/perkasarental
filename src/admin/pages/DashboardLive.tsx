import { useMemo } from "react";
import { Card, Kpi, DataTable, Info } from "../ui";
import { Donut, BarChart } from "../charts";
import { PageHeader } from "../Shell";
import { Icon, type IconName } from "../../components/Icon";
import { Link, navigate } from "../router";
import { useRentalState, type Rental } from "../rentalStore";
import { StatusBadge, rentalTotal, unitName, fmtDT } from "../RentalForms";
import { catalog } from "../../lib/catalog";
import { STATUS_LABEL, fromMs, returnAlert, type RentalStatus } from "../../lib/rental";
import { fmtRp } from "../mock";

const COLOR: Record<RentalStatus, string> = {
  new_inquiry: "#5b8def", under_review: "#e8a317", quoted: "#9a9ca0", waiting_payment: "#f0c15a", confirmed: "#2e9e5b", docs_review: "#7dbb95",
  ready_for_handover: "#4aa877", active: "#171717", overdue: "#e2010f", returned: "#8bd0a5", completed: "#b9dfc7", cancelled: "#cfd0d3",
};
const MONTHS = ["Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"];
const RUNNING: RentalStatus[] = ["active", "overdue"];
const HOLDING: RentalStatus[] = ["confirmed", "docs_review", "ready_for_handover", "active", "overdue"];
const addMonths = (ym: string, n: number) => { const d = new Date(Date.UTC(+ym.slice(0, 4), +ym.slice(5, 7) - 1 + n, 1)); return d.toISOString().slice(0, 7); };
/** Pendapatan sewa (estimasi): sewa + ongkos antar + denda, dari booking yang sudah dikembalikan. Pembayaran belum dicatat di sistem. */
export const revenueOf = (r: Rental): number => rentalTotal(r) + (r.deliveryFee ?? 0) + (r.lateFeeAmount ?? 0);
const isRevenue = (r: Rental) => !!r.returnedAt && (r.status === "returned" || r.status === "completed");

/** Dashboard dari data asli (alur sewa di database). Tanpa data keuangan/biaya: itu belum dicatat di sistem. */
export function DashboardLive() {
  const { rentals, customers } = useRentalState();
  const now = fromMs(Date.now()); const today = now.slice(0, 10); const ym = today.slice(0, 7);
  const name = (r: Rental) => customers.find((c) => c.id === r.customerId)?.name ?? "—";
  const d = useMemo(() => {
    const fleet = catalog.vehicles.length;
    const inUse = new Set(rentals.filter((r) => RUNNING.includes(r.status) && r.vehicleId).map((r) => r.vehicleId)).size;
    const months = Array.from({ length: 6 }, (_, i) => addMonths(ym, i - 5));
    const created = months.map((m) => rentals.filter((r) => r.createdAt.startsWith(m)).length);
    const revenue = months.map((m) => rentals.filter((r) => isRevenue(r) && r.returnedAt!.startsWith(m)).reduce((s, r) => s + revenueOf(r), 0));
    const dist = (Object.keys(COLOR) as RentalStatus[]).map((s) => ({ label: STATUS_LABEL[s], value: rentals.filter((r) => r.status === s).length, color: COLOR[s] })).filter((x) => x.value > 0);
    const todayList = rentals.filter((r) => HOLDING.includes(r.status) && (RUNNING.includes(r.status) || r.startAt.startsWith(today) || r.endAt.startsWith(today)));
    const recent = [...rentals].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, 5);
    const todo: { icon: IconName; title: string; text: string }[] = [];
    const nNew = rentals.filter((r) => r.status === "new_inquiry").length;
    if (nNew) todo.push({ icon: "inbox", title: `${nNew} permintaan baru`, text: "Belum ditinjau admin." });
    const nDocs = rentals.filter((r) => r.docs && !r.docsApproved && !r.docRejectReason && ["new_inquiry", "under_review", "quoted", "waiting_payment", "confirmed", "docs_review"].includes(r.status)).length;
    if (nDocs) todo.push({ icon: "inbox", title: `${nDocs} dokumen perlu review`, text: "KTP, KK, dan SIM sudah diunggah customer." });
    const late = rentals.filter((r) => returnAlert(r, now) !== "none" || r.status === "overdue");
    if (late.length) todo.push({ icon: "clock", title: `${late.length} unit melewati jam kembali`, text: late.map((r) => `${unitName(r)} (${name(r)})`).slice(0, 2).join(", ") });
    const nHand = rentals.filter((r) => r.status === "ready_for_handover").length;
    if (nHand) todo.push({ icon: "car", title: `${nHand} siap serah-terima`, text: "Verifikasi dan tanda tangan, lalu mulai sewa." });
    return { fleet, inUse, months, created, revenue, dist, todayList, recent, todo, monthRev: revenue[5], monthNew: created[5] };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rentals, customers, today]);
  const go = () => navigate("/admin/booking");

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan operasional rental Anda." />
      <div className="adm-grid adm-grid--4">
        <Kpi icon="inbox" label="Permintaan Bulan Ini" value={String(d.monthNew)} note="inquiry + booking baru bulan ini" />
        <Kpi icon="car" label="Unit Disewa" value={`${d.inUse} / ${d.fleet}`} note="unit sedang di tangan customer" />
        <Kpi icon="wallet" label="Pendapatan Sewa (estimasi)" value={fmtRp(d.monthRev)} note="dari sewa yang sudah kembali bulan ini" />
        <Kpi icon="chart" label="Tingkat Utilisasi Unit" value={`${d.fleet ? Math.round((d.inUse / d.fleet) * 100) : 0}%`} note="saat ini" />
      </div>

      <div className="adm-grid adm-grid--main">
        <Card title="Tren Permintaan"><BarChart label="Jumlah permintaan per bulan" labels={d.months.map((m) => MONTHS[+m.slice(5) - 1])} series={[{ name: "Permintaan", color: "#e2010f", values: d.created }]} format={(n) => (Number.isInteger(n) ? String(n) : "")} /></Card>
        <Card title="Status Booking">{d.dist.length ? <Donut data={d.dist} center={String(rentals.length)} sub="Booking" /> : <p className="adm-sub">Belum ada data.</p>}</Card>
      </div>

      <div className="adm-grid adm-grid--half">
        <Card title="Jadwal Rental Hari Ini" action={<Link className="adm-link" to="/admin/kalender">Lihat kalender <Icon name="arrow" size={14} /></Link>} flush>
          {d.todayList.length ? (
            <DataTable rows={d.todayList} rowKey={(r) => r.id} onRowClick={go} columns={[
              { key: "v", header: "Unit", render: (r) => <strong>{unitName(r)}</strong> },
              { key: "c", header: "Pelanggan", render: (r) => name(r) },
              { key: "w", header: "Jadwal", render: (r) => `${fmtDT(r.startAt)} → ${fmtDT(r.endAt)}` },
              { key: "s", header: "Status", render: (r) => <StatusBadge s={r.status} /> },
            ]} />
          ) : <p className="adm-sub adm-pad">Tidak ada jadwal serah-terima atau pengembalian hari ini.</p>}
        </Card>
        <Card title="Booking Terbaru" action={<Link className="adm-link" to="/admin/booking">Lihat semua <Icon name="arrow" size={14} /></Link>} flush>
          {d.recent.length ? (
            <DataTable rows={d.recent} rowKey={(r) => r.id} onRowClick={go} columns={[
              { key: "id", header: "ID", render: (r) => <strong>{r.code}</strong> },
              { key: "c", header: "Pelanggan", render: (r) => name(r) },
              { key: "n", header: "Nilai", align: "right", render: (r) => fmtRp(rentalTotal(r)) },
              { key: "s", header: "Status", render: (r) => <StatusBadge s={r.status} /> },
            ]} />
          ) : <p className="adm-sub adm-pad">Belum ada booking.</p>}
        </Card>
      </div>

      <div className="adm-grid adm-grid--half">
        <Card title="Pendapatan Sewa 6 Bulan (estimasi)">
          <BarChart label="Pendapatan sewa per bulan" labels={d.months.map((m) => MONTHS[+m.slice(5) - 1])} format={(n) => `${Math.round(n / 1e5) / 10} jt`} series={[{ name: "Pendapatan", color: "#e2010f", values: d.revenue }]} />
          <Info text="Dihitung dari sewa yang sudah dikembalikan: tarif × hari + ongkos antar + denda. Pembayaran, biaya operasional, dan laba belum dicatat di sistem (modul Keuangan masih contoh)." />
        </Card>
        <Card title="Perlu Tindakan">
          {d.todo.length ? (
            <ul className="adm-notif">
              {d.todo.map((n) => (
                <li key={n.title}><Link to="/admin/booking"><span className="adm-notif__icon"><Icon name={n.icon} size={18} /></span><span><strong>{n.title}</strong><small>{n.text}</small></span></Link></li>
              ))}
            </ul>
          ) : <p className="adm-sub">Tidak ada yang perlu ditindak sekarang.</p>}
        </Card>
      </div>
    </>
  );
}
