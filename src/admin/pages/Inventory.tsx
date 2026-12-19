import { useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, DataTable, Dl, Field, MaintBadge, Modal, Search, Tabs, Toolbar, VehicleBadge, BookingBadge, useToast, DEMO } from "../ui";
import { Link, navigate } from "../router";
import { Icon } from "../../components/Icon";
import { bookings, customerById, fmtDate, fmtNum, fmtRp, maintenance, vehicleById, vehicles, type Vehicle, type VehicleStatus } from "../mock";

const STATUSES: VehicleStatus[] = ["Available", "Reserved", "Rented", "Maintenance", "Inactive"];

export function Inventory() {
  const [q, setQ] = useState(""); const [st, setSt] = useState("");
  const rows = vehicles.filter((v) => (!st || v.status === st) && (!q || `${v.name} ${v.plate}`.toLowerCase().includes(q.toLowerCase())));
  return (
    <>
      <PageHeader title="Unit & Inventory" subtitle="Setiap kendaraan fisik memiliki catatan sendiri." actions={<Button icon="plus" onClick={() => navigate("/admin/unit/baru")}>Tambah Unit</Button>} />
      <div className="adm-chips">{STATUSES.map((s) => <button key={s} type="button" className={st === s ? "is-on" : ""} aria-pressed={st === s} onClick={() => setSt(st === s ? "" : s)}>{s} <b>{vehicles.filter((v) => v.status === s).length}</b></button>)}</div>
      <Card flush>
        <div className="adm-pad"><Toolbar><Search value={q} onChange={setQ} placeholder="Cari nama atau plat" /></Toolbar></div>
        <DataTable rows={rows} rowKey={(v) => v.id} onRowClick={(v) => navigate(`/admin/unit/${v.id}`)} columns={[
          { key: "n", header: "Unit", render: (v) => <><strong>{v.name}</strong><small className="adm-sub">{v.model}</small></> },
          { key: "p", header: "Plat", render: (v) => v.plate },
          { key: "y", header: "Tahun", render: (v) => v.year },
          { key: "t", header: "Transmisi", render: (v) => v.transmission },
          { key: "c", header: "Kursi", render: (v) => v.seats },
          { key: "o", header: "Kepemilikan", render: (v) => v.ownership },
          { key: "pr", header: "Harga/hari", align: "right", render: (v) => fmtRp(v.price) },
          { key: "s", header: "Status", render: (v) => <VehicleBadge s={v.status} /> },
        ]} />
      </Card>
    </>
  );
}

type DTab = "info" | "sewa" | "perawatan" | "riwayat";
export function VehicleDetail({ id }: { id: string }) {
  const v = vehicleById(id);
  const [tab, setTab] = useState<DTab>("info");
  if (!v) return <><PageHeader title="Unit tidak ditemukan" back={{ to: "/admin/unit", label: "Unit & Inventory" }} /><Card>ID {id} tidak ada pada data contoh.</Card></>;
  const rentals = bookings.filter((b) => b.vehicleId === v.id);
  const maint = maintenance.filter((m) => m.vehicleId === v.id);
  const log = [
    ...rentals.map((b) => ({ d: b.start, t: `Booking ${b.id} — ${b.status}` })),
    ...maint.map((m) => ({ d: m.start, t: `Perawatan: ${m.type} (${m.status})` })),
    { d: "2026-06-01", t: "Unit ditambahkan ke inventory" },
  ].sort((a, b) => b.d.localeCompare(a.d));
  return (
    <>
      <PageHeader title={v.name} subtitle={`${v.plate} · ${v.model}`} back={{ to: "/admin/unit", label: "Unit & Inventory" }}
        actions={<><VehicleBadge s={v.status} /><Button variant="outline" icon="edit" onClick={() => navigate(`/admin/unit/${v.id}/edit`)}>Edit Unit</Button></>} />
      <Tabs label="Detail unit" value={tab} onChange={setTab} tabs={[{ id: "info", label: "Informasi" }, { id: "sewa", label: "Riwayat Sewa" }, { id: "perawatan", label: "Riwayat Perawatan" }, { id: "riwayat", label: "Riwayat Kendaraan" }]} />
      {tab === "info" && (
        <div className="adm-grid adm-grid--detail">
          <div className="adm-stack">
            <Card title="Spesifikasi"><Dl items={[["Merek / Model", `${v.brand} ${v.model}`], ["Plat", v.plate], ["Tahun", v.year], ["Transmisi", v.transmission], ["Kapasitas", `${v.seats} penumpang`], ["Kepemilikan", v.ownership], ["Odometer", `${fmtNum(v.odometer)} km`]]} /></Card>
            <Card title="Foto Kendaraan"><div className="adm-photos">{[1, 2, 3].map((i) => <div key={i} className="adm-photo"><Icon name="image" size={28} /><span>Foto {i}</span></div>)}</div></Card>
          </div>
          <div className="adm-stack">
            <Card title="Harga"><Dl items={[["Harga sewa / hari", <strong>{fmtRp(v.price)}</strong>], ["Tambahan sopir / hari", fmtRp(v.driverPrice)]]} /></Card>
            <Card title="Dokumen"><ul className="adm-docs">{v.docs.map((d) => <li key={d.name}><Icon name="file" size={18} /><span>{d.name}<small>Berlaku s/d {fmtDate(d.expiry)}</small></span>{d.expiry < "2027-03-01" && <Badge tone="amber">Segera habis</Badge>}</li>)}</ul></Card>
          </div>
        </div>
      )}
      {tab === "sewa" && <Card flush><DataTable rows={rentals} rowKey={(b) => b.id} onRowClick={(b) => navigate(`/admin/booking/${b.id}`)} empty="Belum ada riwayat sewa." columns={[
        { key: "i", header: "Booking", render: (b) => <strong>{b.id}</strong> }, { key: "c", header: "Pelanggan", render: (b) => customerById(b.customerId)?.name },
        { key: "d", header: "Tanggal", render: (b) => `${fmtDate(b.start)} – ${fmtDate(b.end)}` }, { key: "n", header: "Nilai", align: "right", render: (b) => fmtRp(b.value) }, { key: "s", header: "Status", render: (b) => <BookingBadge s={b.status} /> },
      ]} /></Card>}
      {tab === "perawatan" && <Card flush><DataTable rows={maint} rowKey={(m) => m.id} empty="Belum ada riwayat perawatan." columns={[
        { key: "t", header: "Jenis", render: (m) => <strong>{m.type}</strong> }, { key: "d", header: "Tanggal", render: (m) => fmtDate(m.start) }, { key: "c", header: "Biaya", align: "right", render: (m) => fmtRp(m.cost) }, { key: "s", header: "Status", render: (m) => <MaintBadge s={m.status} /> },
      ]} /></Card>}
      {tab === "riwayat" && <Card><ul className="adm-timeline">{log.map((l, i) => <li key={i}><time>{fmtDate(l.d)}</time>{l.t}</li>)}</ul><p className="adm-note"><Badge tone="gray">Demo</Badge> Riwayat contoh digabung dari booking & perawatan.</p></Card>}
      <p className="adm-foot"><Link className="adm-link" to="/admin/kalender">Lihat jadwal di Kalender Unit →</Link></p>
    </>
  );
}

export function VehicleForm({ id }: { id?: string }) {
  const toast = useToast();
  const v: Vehicle | undefined = id ? vehicleById(id) : undefined;
  const [photos, setPhotos] = useState<string[]>([]);
  const [docs, setDocs] = useState<Record<string, string>>({});
  const [confirm, setConfirm] = useState(false);
  const save = (e: React.FormEvent) => { e.preventDefault(); toast(DEMO); navigate(id ? `/admin/unit/${id}` : "/admin/unit"); };
  return (
    <>
      <PageHeader title={v ? `Edit ${v.name}` : "Tambah Unit"} subtitle="Satu catatan untuk satu kendaraan fisik." back={{ to: id ? `/admin/unit/${id}` : "/admin/unit", label: "Kembali" }} />
      <form onSubmit={save}>
        <Card title="Data Kendaraan">
          <div className="adm-formgrid">
            <Field label="Nama unit"><input required defaultValue={v?.name} placeholder="mis. Toyota Avanza #3" /></Field>
            <Field label="Merek"><input required defaultValue={v?.brand} /></Field>
            <Field label="Model"><input required defaultValue={v?.model} /></Field>
            <Field label="Plat nomor"><input required defaultValue={v?.plate} placeholder="B 0000 XXX" /></Field>
            <Field label="Tahun produksi"><input type="number" min={2000} max={2030} required defaultValue={v?.year} /></Field>
            <Field label="Transmisi"><select defaultValue={v?.transmission}><option>Manual</option><option>Automatic</option></select></Field>
            <Field label="Kapasitas penumpang"><input type="number" min={1} max={30} required defaultValue={v?.seats} /></Field>
            <Field label="Kepemilikan"><select defaultValue={v?.ownership}><option>Milik Sendiri</option><option>Titipan Mitra</option><option>Leasing</option></select></Field>
            <Field label="Harga sewa / hari (Rp)"><input type="number" min={0} required defaultValue={v?.price} /></Field>
            <Field label="Tambahan sopir / hari (Rp)"><input type="number" min={0} defaultValue={v?.driverPrice} /></Field>
            <Field label="Status"><select defaultValue={v?.status ?? "Available"}>{STATUSES.map((s) => <option key={s}>{s}</option>)}</select></Field>
            <Field label="Odometer (km)"><input type="number" min={0} defaultValue={v?.odometer} /></Field>
          </div>
        </Card>
        <Card title="Foto Kendaraan">
          <div className="adm-photos">
            {photos.map((u) => <img key={u} src={u} alt="Pratinjau foto" className="adm-photo" />)}
            <label className="adm-photo adm-photo--add"><Icon name="plus" size={24} /><span>Tambah foto</span>
              <input type="file" accept="image/*" multiple hidden onChange={(e) => setPhotos((p) => [...p, ...Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f))])} /></label>
          </div>
          <p className="adm-note">Pratinjau lokal saja; file tidak diunggah ke mana pun.</p>
        </Card>
        <Card title="Dokumen Kendaraan">
          <ul className="adm-docs">
            {["STNK", "Pajak Tahunan", "Asuransi"].map((n) => (
              <li key={n}><Icon name="file" size={18} /><span>{n}<small>{docs[n] ?? "Belum ada file"}</small></span>
                <label className="adm-btn adm-btn--outline">Pilih file<input type="file" hidden onChange={(e) => setDocs((d) => ({ ...d, [n]: e.target.files?.[0]?.name ?? "" }))} /></label></li>
            ))}
          </ul>
        </Card>
        <div className="adm-formbar">
          {v && <Button variant="danger" icon="trash" onClick={() => setConfirm(true)}>Nonaktifkan</Button>}
          <span style={{ flex: 1 }} />
          <Button variant="outline" onClick={() => navigate(id ? `/admin/unit/${id}` : "/admin/unit")}>Batal</Button>
          <button type="submit" className="adm-btn adm-btn--primary">Simpan Unit</button>
        </div>
      </form>
      {confirm && <Modal title="Nonaktifkan unit?" onClose={() => setConfirm(false)} footer={<><Button variant="outline" onClick={() => setConfirm(false)}>Batal</Button><Button variant="danger" onClick={() => { setConfirm(false); toast(DEMO); }}>Nonaktifkan</Button></>}>
        <p>Unit nonaktif tidak akan muncul untuk booking baru. Riwayat tetap tersimpan.</p></Modal>}
    </>
  );
}
