import { useState } from "react";
import { PageHeader } from "../Shell";
import { Button, Card, DataTable, Field, Info, MaintBadge, Modal, Stat, useToast, DEMO } from "../ui";
import { flowDb } from "../../lib/api";
import { MaintenanceLive } from "./MaintenanceLive";
import { fmtDate, fmtNum, fmtRp, maintenance, vehicleById, vehicles, diffDays, TODAY } from "../mock";

export function MaintenancePage() { return flowDb ? <MaintenanceLive /> : <MaintenanceDemo />; }

function MaintenanceDemo() {
  const toast = useToast();
  const [modal, setModal] = useState(false);
  const cost = maintenance.filter((m) => m.status === "Selesai" || m.status === "Berlangsung").reduce((a, m) => a + m.cost, 0);
  const upcoming = [...maintenance].filter((m) => m.status !== "Selesai").sort((a, b) => a.start.localeCompare(b.start));
  const reminders = vehicles.map((v) => ({ v, m: [...maintenance].filter((m) => m.vehicleId === v.id).sort((a, b) => b.start.localeCompare(a.start))[0] })).filter((r) => r.m).sort((a, b) => a.m.nextDate.localeCompare(b.m.nextDate)).slice(0, 5);
  return (
    <>
      <PageHeader title="Perawatan" subtitle="Jadwal servis, riwayat, dan pengingat servis berikutnya." actions={<Button icon="plus" onClick={() => setModal(true)}>Jadwalkan Perawatan</Button>} />
      <div className="adm-grid adm-grid--4">
        <Stat label="Berlangsung" value={String(maintenance.filter((m) => m.status === "Berlangsung").length)} />
        <Stat label="Terjadwal" value={String(maintenance.filter((m) => m.status === "Terjadwal").length)} />
        <Stat label="Terlambat" value={String(maintenance.filter((m) => m.status === "Terlambat").length)} tone="red" />
        <Stat label="Biaya perawatan (Jan)" value={fmtRp(cost)} />
      </div>
      <div className="adm-grid adm-grid--main">
        <Card title="Jadwal & Riwayat Perawatan" flush>
          <DataTable rows={maintenance} rowKey={(m) => m.id} columns={[
            { key: "u", header: "Unit", render: (m) => <><strong>{vehicleById(m.vehicleId)?.name}</strong><small className="adm-sub">{vehicleById(m.vehicleId)?.plate}</small></> },
            { key: "t", header: "Jenis", render: (m) => m.type }, { key: "d", header: "Tanggal", render: (m) => fmtDate(m.start) },
            { key: "v", header: "Bengkel", render: (m) => m.vendor }, { key: "c", header: "Biaya", align: "right", render: (m) => fmtRp(m.cost) },
            { key: "s", header: "Status", render: (m) => <MaintBadge s={m.status} /> },
          ]} />
        </Card>
        <div className="adm-stack">
          <Card title="Pengingat Servis Berikutnya">
            <ul className="adm-remind">{reminders.map(({ v, m }) => { const d = diffDays(TODAY, m.nextDate); return <li key={v.id}><strong>{v.name}</strong><span>{fmtDate(m.nextDate)} atau {fmtNum(m.nextKm)} km</span><em className={d < 0 ? "is-red" : ""}>{d < 0 ? `Terlambat ${-d} hari` : `${d} hari lagi`}</em></li>; })}</ul>
          </Card>
          <Card title="Akan Datang"><ul className="adm-remind">{upcoming.slice(0, 3).map((m) => <li key={m.id}><strong>{vehicleById(m.vehicleId)?.plate}</strong><span>{m.type}</span><em>{fmtDate(m.start)}</em></li>)}</ul></Card>
        </div>
      </div>
      {modal && <Modal title="Jadwalkan Perawatan" onClose={() => setModal(false)} footer={<><Button variant="outline" onClick={() => setModal(false)}>Batal</Button><Button onClick={() => { setModal(false); toast(DEMO); }}>Simpan</Button></>}>
        <div className="adm-formgrid">
          <Field label="Unit"><select>{vehicles.map((v) => <option key={v.id}>{v.name}</option>)}</select></Field>
          <Field label="Jenis perawatan"><input placeholder="mis. Ganti oli" /></Field>
          <Field label="Tanggal mulai"><input type="date" /></Field>
          <Field label="Tanggal selesai"><input type="date" /></Field>
          <Field label="Bengkel"><input /></Field><Field label="Estimasi biaya (Rp)"><input type="number" min={0} /></Field>
        </div><Info text="Jadwal yang disimpan nanti otomatis memblokir unit di Kalender." />
      </Modal>}
    </>
  );
}
