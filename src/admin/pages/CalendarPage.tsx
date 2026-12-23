import { useMemo, useState } from "react";
import { PageHeader } from "../Shell";
import { Button, Card, Tabs, Badge } from "../ui";
import { addDays, bookings, customerById, diffDays, fmtDate, fmtShort, maintenance, TODAY as DEMO_TODAY, vehicles } from "../mock";
import { navigate } from "../router";
import { flowDb } from "../../lib/api";
import { assignLanes, useLiveCalendar, type CalEvent } from "../calendarData";
import { fromMs } from "../../lib/rental";

type View = "hari" | "minggu" | "bulan";
type Kind = "confirmed" | "active" | "hold" | "maintenance" | "overdue";
interface Ev { id: string; vehicleId: string; start: string; end: string; kind: Kind; label: string; to?: string; returning?: boolean; time?: string }

const KIND: Record<Kind, { label: string; cls: string }> = {
  confirmed: { label: "Booking Terkonfirmasi", cls: "ev--confirmed" },
  active: { label: "Sewa Aktif", cls: "ev--active" },
  hold: { label: "Hold Sementara", cls: "ev--hold" },
  maintenance: { label: "Perawatan", cls: "ev--maint" },
  overdue: { label: "Terlambat", cls: "ev--overdue" },
};

const demoEvents: Ev[] = [
  ...bookings.flatMap((b): Ev[] => {
    const kind: Kind | null = b.status === "Confirmed" ? "confirmed" : b.status === "Active" ? "active" : b.status === "Waiting Payment" ? "hold" : b.status === "Overdue" ? "overdue" : null;
    if (!kind) return [];
    const ret = (kind === "active" || kind === "overdue") && diffDays(DEMO_TODAY, b.end) <= 2;
    return [{ id: b.id, vehicleId: b.vehicleId, start: b.start, end: b.end, kind, label: `${customerById(b.customerId)?.name} · ${b.id}`, to: `/admin/booking/${b.id}`, returning: ret }];
  }),
  ...maintenance.filter((m) => m.status === "Berlangsung" || m.status === "Terjadwal").map((m): Ev => ({ id: m.id, vehicleId: m.vehicleId, start: m.start, end: m.end, kind: "maintenance", label: m.type, to: "/admin/perawatan" })),
];

export function CalendarPage() {
  const live = useLiveCalendar(flowDb);
  const TODAY = live ? fromMs(Date.now()).slice(0, 10) : DEMO_TODAY;
  const events: Ev[] = live ? live.events.map((e: CalEvent) => ({ ...e, to: e.booking ? "/admin/booking" : "/admin/perawatan" })) : demoEvents;
  const [view, setView] = useState<View>("minggu");
  const [anchor, setAnchor] = useState(TODAY);
  const span = view === "hari" ? 1 : view === "minggu" ? 7 : 31;
  const start = view === "minggu" ? addDays(anchor, -((new Date(anchor + "T00:00:00Z").getUTCDay() + 6) % 7)) : view === "bulan" ? anchor.slice(0, 8) + "01" : anchor;
  const days = useMemo(() => Array.from({ length: view === "bulan" ? new Date(Date.UTC(+start.slice(0, 4), +start.slice(5, 7), 0)).getUTCDate() : span }, (_, i) => addDays(start, i)), [start, view, span]);
  const end = days[days.length - 1];
  const step = view === "hari" ? 1 : view === "minggu" ? 7 : 31;
  const move = (dir: number) => setAnchor(view === "bulan" ? addDays(start, dir > 0 ? 32 : -1).slice(0, 8) + "01" : addDays(anchor, dir * step));
  const dow = (iso: string) => ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"][new Date(iso + "T00:00:00Z").getUTCDay()];
  const vEvents = (id: string) => events.filter((e) => e.vehicleId === id && e.end >= start && e.start <= end);
  const fleet = live ? live.units : vehicles.filter((v) => v.status !== "Inactive" || events.some((e) => e.vehicleId === v.id));

  return (
    <>
      <PageHeader title="Kalender Unit" subtitle="Jadwal sewa, hold, dan perawatan per kendaraan." />
      <Card flush>
        <div className="adm-pad adm-calbar">
          <Tabs label="Tampilan kalender" value={view} onChange={(v) => { setView(v); setAnchor(TODAY); }} tabs={[{ id: "hari", label: "Harian" }, { id: "minggu", label: "Mingguan" }, { id: "bulan", label: "Bulanan" }]} />
          <div className="adm-calnav">
            <Button variant="outline" aria-label="Sebelumnya" onClick={() => move(-1)}>‹</Button>
            <strong>{view === "hari" ? fmtDate(start) : `${fmtShort(start)} – ${fmtDate(end)}`}</strong>
            <Button variant="outline" aria-label="Berikutnya" onClick={() => move(1)}>›</Button>
            <Button variant="ghost" onClick={() => setAnchor(TODAY)}>Hari ini</Button>
          </div>
        </div>
        <ul className="adm-legend2" aria-label="Legenda">
          {(Object.keys(KIND) as Kind[]).map((k) => <li key={k}><i className={KIND[k].cls} />{KIND[k].label}</li>)}
          <li><i className="ev--ret" />Segera kembali</li>
        </ul>

        {view === "hari" ? (
          <ul className="adm-daylist">
            {fleet.map((v) => {
              const list = events.filter((e) => e.vehicleId === v.id && e.start <= start && e.end >= start);
              return (
                <li key={v.id}>
                  <div><strong>{v.name}</strong><small className="adm-sub">{v.plate}</small></div>
                  <div className="adm-daylist__ev">
                    {list.length === 0 ? <Badge tone="green">Tersedia</Badge> : list.map((e) => (
                      <button key={e.id} type="button" className={`adm-ev ${KIND[e.kind].cls}`} onClick={() => e.to && navigate(e.to)}>{KIND[e.kind].label}: {e.label} ({fmtShort(e.start)}–{fmtShort(e.end)}{e.time ? `, ${e.time}` : ""})</button>
                    ))}
                  </div>
                </li>
              );
            })}
          </ul>
        ) : (
          <div className="adm-cal" tabIndex={0} role="region" aria-label="Kalender (dapat digeser)">
            <div className="adm-cal__inner" style={{ ["--n" as string]: days.length, ["--col" as string]: view === "bulan" ? "38px" : "86px" }}>
              <div className="adm-cal__row adm-cal__row--head">
                <div className="adm-cal__name">Unit</div>
                <div className="adm-cal__days">{days.map((d) => <div key={d} className={d === TODAY ? "is-today" : ""}><small>{dow(d)}</small>{+d.slice(8)}</div>)}</div>
              </div>
              {fleet.map((v) => (
                <div className="adm-cal__row" key={v.id}>
                  <div className="adm-cal__name"><strong>{v.name}</strong><small>{v.plate}</small></div>
                  <div className="adm-cal__days adm-cal__track">
                    {days.map((d, i) => <div key={d} style={{ gridColumn: i + 1, gridRow: 1 }} className={d === TODAY ? "is-today" : ""} />)}
                    {vEvents(v.id).map((e, i, arr) => {
                      const lanes = assignLanes(arr);
                      const s = Math.max(diffDays(start, e.start), 0), t = Math.min(diffDays(start, e.end), days.length - 1);
                      return (
                        <button key={e.id} type="button" className={`adm-ev ${KIND[e.kind].cls}${e.returning ? " ev--ret" : ""}`}
                          style={{ gridColumn: `${s + 1} / ${t + 2}`, gridRow: lanes[i] + 1 }} title={`${KIND[e.kind].label}: ${e.label} (${fmtShort(e.start)}–${fmtShort(e.end)}${e.time ? `, ${e.time}` : ""})`}
                          onClick={() => e.to && navigate(e.to)}>{view === "bulan" && t - s < 2 ? "" : e.label}</button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </Card>
      {live?.error && <p className="adm-foot" role="alert">Gagal memuat jadwal dari server. Coba muat ulang halaman.</p>}
      {live?.loading && <p className="adm-foot">Memuat jadwal…</p>}
      <p className="adm-foot">{live ? "Jadwal dari database (hold dan booking yang menahan unit, dimuat ulang tiap 30 detik). Inquiry/Under Review/Quoted tidak memblokir jadwal. Tiap sewa menahan unit sampai 2 jam setelah jam selesai." : "Booking Under Review/Quoted tidak memblokir jadwal. Ketersediaan di sini hanya tampilan contoh, bukan perhitungan real-time."}</p>
    </>
  );
}
