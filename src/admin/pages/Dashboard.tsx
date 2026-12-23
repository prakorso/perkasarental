import { Info, Card, Kpi, DataTable, BookingBadge } from "../ui";
import { Donut, BarChart } from "../charts";
import { PageHeader } from "../Shell";
import { Icon, type IconName } from "../../components/Icon";
import { Link, navigate } from "../router";
import { flowDb } from "../../lib/api";
import { DashboardLive } from "./DashboardLive";
import { bookings, customerById, vehicleById, fmtJt, fmtRp, fmtShort, TODAY, addDays, notifications, monthly, vehicles, BOOKING_STATUSES, type Booking, type NotifKind } from "../mock";

const trend = { labels: ["Agu", "Sep", "Okt", "Nov", "Des", "Jan"], values: [38, 44, 41, 52, 67, 58] };
const statusColors: Record<string, string> = {
  "New Inquiry": "#5b8def", "Under Review": "#e8a317", Quoted: "#9a9ca0", "Waiting Payment": "#f0c15a", Confirmed: "#2e9e5b", Active: "#171717", Completed: "#8bd0a5", Cancelled: "#cfd0d3", Overdue: "#e2010f",
};
const notifIcon: Record<NotifKind, IconName> = { inquiry: "inbox", return: "car", overdue: "clock", maintenance: "wrench", automation: "zap" };

export function Dashboard() { return flowDb ? <DashboardLive /> : <DashboardDemo />; }

function DashboardDemo() {
  const rented = vehicles.filter((v) => v.status === "Rented").length;
  const fleet = vehicles.filter((v) => v.status !== "Inactive").length;
  const util = Math.round(((rented + vehicles.filter((v) => v.status === "Reserved").length) / fleet) * 100);
  const dist = BOOKING_STATUSES.map((s) => ({ label: s, value: bookings.filter((b) => b.status === s).length, color: statusColors[s] })).filter((d) => d.value > 0);
  const today = bookings.filter((b) => (b.status === "Active" || b.status === "Confirmed" || b.status === "Overdue") && (b.start === TODAY || b.end === TODAY || b.status === "Overdue" || (b.start <= TODAY && b.end >= TODAY) || b.start === addDays(TODAY, 1)));
  const recent = [...bookings].sort((a, b) => b.created.localeCompare(a.created) || b.id.localeCompare(a.id)).slice(0, 5);
  const rev = monthly.revenue[5], exp = monthly.expense[5];
  const go = (b: Booking) => navigate(`/admin/booking/${b.id}`);

  return (
    <>
      <PageHeader title="Dashboard" subtitle="Ringkasan operasional rental Anda." />
      <div className="adm-grid adm-grid--4">
        <Kpi icon="inbox" label="Total Booking" value="58" delta={36} />
        <Kpi icon="car" label="Unit Disewa" value={`${rented} / ${fleet}`} note="unit aktif sedang disewa" />
        <Kpi icon="wallet" label="Pendapatan Rental" value={fmtJt(rev)} delta={12.4} />
        <Kpi icon="chart" label="Tingkat Utilisasi Unit" value={`${util}%`} delta={4.2} />
      </div>

      <div className="adm-grid adm-grid--main">
        <Card title="Tren Booking"><BarChart label="Jumlah booking per bulan" labels={trend.labels} series={[{ name: "Booking", color: "#e2010f", values: trend.values }]} format={(n) => String(Math.round(n))} /></Card>
        <Card title="Status Booking"><Donut data={dist} center={String(bookings.length)} sub="Booking" /></Card>
      </div>

      <div className="adm-grid adm-grid--half">
        <Card title="Jadwal Rental Hari Ini" action={<Link className="adm-link" to="/admin/kalender">Lihat kalender <Icon name="arrow" size={14} /></Link>} flush>
          <DataTable rows={today} rowKey={(b) => b.id} onRowClick={go} columns={[
            { key: "v", header: "Unit", render: (b) => <><strong>{vehicleById(b.vehicleId)?.name}</strong><small className="adm-sub">{vehicleById(b.vehicleId)?.plate}</small></> },
            { key: "c", header: "Pelanggan", render: (b) => customerById(b.customerId)?.name },
            { key: "w", header: "Jadwal", render: (b) => `${fmtShort(b.start)} – ${fmtShort(b.end)}` },
            { key: "s", header: "Status", render: (b) => <BookingBadge s={b.status} /> },
          ]} />
        </Card>
        <Card title="Booking Terbaru" action={<Link className="adm-link" to="/admin/booking">Lihat semua <Icon name="arrow" size={14} /></Link>} flush>
          <DataTable rows={recent} rowKey={(b) => b.id} onRowClick={go} columns={[
            { key: "id", header: "ID", render: (b) => <strong>{b.id}</strong> },
            { key: "c", header: "Pelanggan", render: (b) => customerById(b.customerId)?.name },
            { key: "n", header: "Nilai", align: "right", render: (b) => fmtRp(b.value) },
            { key: "s", header: "Status", render: (b) => <BookingBadge s={b.status} /> },
          ]} />
        </Card>
      </div>

      <div className="adm-grid adm-grid--half">
        <Card title="Ringkasan Keuangan (Jan 2027)" action={<Link className="adm-link" to="/admin/keuangan/laporan">Laporan <Icon name="arrow" size={14} /></Link>}>
          <div className="adm-fin3">
            <div><span>Pendapatan Rental</span><strong>{fmtRp(rev)}</strong></div>
            <div><span>Biaya Operasional</span><strong>{fmtRp(exp)}</strong></div>
            <div><span>Laba Kotor</span><strong className="is-green">{fmtRp(rev - exp)}</strong></div>
          </div>
          <BarChart label="Pendapatan dan biaya 6 bulan" labels={monthly.labels} format={(n) => `${Math.round(n / 1e6)} jt`} series={[{ name: "Pendapatan", color: "#e2010f", values: monthly.revenue }, { name: "Biaya", color: "#171717", values: monthly.expense }]} />
        </Card>
        <Card title="Notifikasi & Aktivitas">
          <ul className="adm-notif">
            {notifications.map((n) => (
              <li key={n.title}>
                <Link to={n.to}>
                  <span className={`adm-notif__icon adm-notif__icon--${n.kind}`}><Icon name={notifIcon[n.kind]} size={18} /></span>
                  <span><strong>{n.title}</strong><small>{n.text}</small></span>
                  <em>{n.time}</em>
                </Link>
              </li>
            ))}
          </ul>
          <Info text="Demo: notifikasi otomatis hanyalah contoh tampilan." />
        </Card>
      </div>
      <p className="adm-foot">Seluruh data pada halaman ini adalah contoh (mock). Tanggal "hari ini" dibekukan pada 18 Jan 2027.</p>
    </>
  );
}
