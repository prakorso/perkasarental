import { useState } from "react";
import { PageHeader } from "../Shell";
import { Badge, Button, Card, DataTable, Field, useToast, DEMO } from "../ui";
import { brand } from "../../config/brand";
import { backendConfigured } from "../supabase";
import { SiteSettingsForm } from "../SiteSettingsForm";
import { fmtRp, vehicles } from "../mock";

const services = [{ n: "Tanpa Sopir (Self-drive)", d: "Penyewa mengemudi sendiri.", on: true }, { n: "Dengan Sopir", d: "Sopir disediakan; tarif tambahan per hari.", on: true }, { n: "Antar-Jemput Unit", d: "Pengantaran unit ke lokasi penyewa.", on: false }];

export function PricingPage() {
  const toast = useToast();
  const [svc, setSvc] = useState(services);
  return (
    <>
      <PageHeader title="Harga & Layanan" subtitle="Tarif sewa per unit dan opsi layanan." />
      <Card title="Tarif Sewa" flush action={<Button onClick={() => toast(DEMO)}>Simpan Tarif</Button>}>
        <DataTable rows={vehicles} rowKey={(v) => v.id} columns={[
          { key: "n", header: "Unit", render: (v) => <><strong>{v.name}</strong><small className="adm-sub">{v.plate}</small></> },
          { key: "p", header: "Harga / hari (Rp)", render: (v) => <input className="adm-cell-input" type="number" min={0} defaultValue={v.price} aria-label={`Harga ${v.name}`} /> },
          { key: "d", header: "Tambahan sopir / hari (Rp)", render: (v) => <input className="adm-cell-input" type="number" min={0} defaultValue={v.driverPrice} aria-label={`Tambahan sopir ${v.name}`} /> },
          { key: "f", header: "Tampil di website", align: "right", render: (v) => <>mulai dari {fmtRp(v.price)}</> },
        ]} />
      </Card>
      <Card title="Opsi Layanan">
        <ul className="adm-switches">{svc.map((s, i) => (
          <li key={s.n}><span><strong>{s.n}</strong><small>{s.d}</small></span>
            <button type="button" role="switch" aria-checked={s.on} aria-label={s.n} className={s.on ? "is-on" : ""} onClick={() => setSvc((a) => a.map((x, j) => (j === i ? { ...x, on: !x.on } : x)))}><i /></button></li>
        ))}</ul>
      </Card>
    </>
  );
}

export function UsersPage() {
  return (
    <>
      <PageHeader title="Pengguna" subtitle="MVP memakai satu akun Owner." />
      <Card flush><DataTable rows={[{ n: "Nama Owner", e: "owner@example.com", r: "Owner" }]} rowKey={(r) => r.e} columns={[
        { key: "n", header: "Nama", render: (r) => <strong>{r.n}</strong> }, { key: "e", header: "Email", render: (r) => r.e }, { key: "r", header: "Peran", render: (r) => <Badge tone="dark">{r.r}</Badge> }, { key: "s", header: "Status", render: () => <Badge tone="green">Aktif</Badge> },
      ]} /></Card>
      <p className="adm-foot">Peran tambahan dan pengaturan izin akan dipertimbangkan setelah MVP. Autentikasi belum diimplementasikan pada fase frontend.</p>
    </>
  );
}

export function GeneralSettings() {
  const toast = useToast();
  return (
    <>
      <PageHeader title="Pengaturan Umum" subtitle="Informasi bisnis dan preferensi dasar." />
      {backendConfigured && <SiteSettingsForm />}
      <form onSubmit={(e) => { e.preventDefault(); toast(DEMO); }}>
        {backendConfigured ? null : (
        <Card title="Informasi Bisnis">
          <div className="adm-formgrid">
            <Field label="Nama brand"><input defaultValue={brand.brandName} /></Field>
            <Field label="Tagline"><input defaultValue={brand.brandTagline} /></Field>
            <Field label="WhatsApp"><input defaultValue={brand.contactWhatsApp} /></Field>
            <Field label="Email"><input type="email" defaultValue={brand.brandEmail} /></Field>
            <Field label="Lokasi" full><input defaultValue={brand.brandLocation} /></Field>
          </div>
          <p className="adm-note">Saat ini nilai brand dibaca dari <code>src/config/brand.ts</code>; mengubahnya di sini belum berpengaruh pada website.</p>
        </Card>
        )}
        <Card title="Preferensi">
          <div className="adm-formgrid">
            <Field label="Zona waktu"><select defaultValue="Asia/Jakarta"><option>Asia/Jakarta</option><option>Asia/Makassar</option><option>Asia/Jayapura</option></select></Field>
            <Field label="Mata uang"><select><option>IDR (Rp)</option></select></Field>
            <Field label="Jam serah terima default"><input type="time" defaultValue="09:00" /></Field>
            <Field label="Denda keterlambatan / hari (Rp)"><input type="number" min={0} defaultValue={150000} /></Field>
          </div>
        </Card>
        <div className="adm-formbar"><span style={{ flex: 1 }} /><button type="submit" className="adm-btn adm-btn--primary">Simpan Pengaturan</button></div>
      </form>
    </>
  );
}
