import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { PageHeader } from "./Shell";
import { Badge, Button, Card, DataTable, Field, Modal, Search, Toolbar, useToast } from "./ui";
import { ImageField } from "./ImageField";
import { fmtRp } from "./mock";

type Status = "available" | "maintenance" | "inactive";
interface Row {
  id: string; name: string; plate: string | null; year: number | null; transmission: "manual" | "automatic"; seats: number;
  price_per_day: number; driver_price_per_day: number; image_url: string | null; is_published: boolean; status: Status; sort_order: number;
}
const STATUS_LABEL: Record<Status, string> = { available: "Tersedia", maintenance: "Perawatan", inactive: "Nonaktif" };
const TONE: Record<Status, "green" | "amber" | "gray"> = { available: "green", maintenance: "amber", inactive: "gray" };

interface Form {
  name: string; plate: string; year: string; transmission: "manual" | "automatic"; seats: string; price: string; driver: string;
  image: string; published: boolean; status: Status; order: string;
}
const blank: Form = { name: "", plate: "", year: "", transmission: "manual", seats: "7", price: "", driver: "0", image: "", published: false, status: "available", order: "0" };
const toForm = (r: Row): Form => ({
  name: r.name, plate: r.plate ?? "", year: r.year?.toString() ?? "", transmission: r.transmission, seats: String(r.seats), price: String(r.price_per_day),
  driver: String(r.driver_price_per_day), image: r.image_url ?? "", published: r.is_published, status: r.status, order: String(r.sort_order),
});

export function LiveInventory() {
  const toast = useToast();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState(false);
  const [q, setQ] = useState("");
  const [edit, setEdit] = useState<{ id: string | null; form: Form } | null>(null);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const { data, error: e } = await supabase!.from("vehicles").select("*").order("sort_order").order("created_at");
    if (e) setError(true); else { setRows(data as Row[]); setError(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save() {
    if (!edit) return;
    const f = edit.form;
    const price = Number(f.price), driver = Number(f.driver), seats = Number(f.seats);
    if (f.name.trim().length < 2) return toast("Nama unit minimal 2 karakter.");
    if (!Number.isInteger(price) || price < 0) return toast("Harga sewa harus angka bulat ≥ 0.");
    if (!Number.isInteger(driver) || driver < 0) return toast("Harga sopir harus angka bulat ≥ 0.");
    if (!Number.isInteger(seats) || seats < 1) return toast("Jumlah kursi tidak valid.");
    const payload = {
      name: f.name.trim(), plate: f.plate.trim().toUpperCase() || null, year: f.year ? Number(f.year) : null, transmission: f.transmission, seats,
      price_per_day: price, driver_price_per_day: driver, image_url: f.image || null, is_published: f.published, status: f.status, sort_order: Number(f.order) || 0,
    };
    setSaving(true);
    const { error: e } = edit.id ? await supabase!.from("vehicles").update(payload).eq("id", edit.id) : await supabase!.from("vehicles").insert(payload);
    setSaving(false);
    if (e) return toast(e.code === "23505" ? "Plat nomor ini sudah dipakai unit lain." : "Gagal menyimpan: periksa isian.");
    toast("Unit tersimpan."); setEdit(null); void load();
  }

  async function remove() {
    if (!edit?.id || !window.confirm("Hapus unit ini permanen? Unit yang sudah punya booking tidak bisa dihapus (nonaktifkan saja).")) return;
    const { error: e } = await supabase!.from("vehicles").delete().eq("id", edit.id);
    if (e) return toast(e.code === "23503" ? "Unit sudah dipakai di booking. Ubah statusnya menjadi Nonaktif." : "Gagal menghapus.");
    toast("Unit dihapus."); setEdit(null); void load();
  }

  const shown = (rows ?? []).filter((r) => !q || `${r.name} ${r.plate ?? ""}`.toLowerCase().includes(q.toLowerCase()));
  const set = <K extends keyof Form>(k: K, v: Form[K]) => setEdit((s) => (s ? { ...s, form: { ...s.form, [k]: v } } : s));
  const f = edit?.form;
  return (
    <>
      <PageHeader title="Unit & Inventory" subtitle="Daftar unit, harga, dan foto yang tampil di website."
        actions={<Button icon="plus" onClick={() => setEdit({ id: null, form: blank })}>Tambah Unit</Button>} />
      <Card flush>
        <div className="adm-pad"><Toolbar><Search value={q} onChange={setQ} placeholder="Cari nama atau plat" /></Toolbar></div>
        {error ? <p className="adm-note adm-pad">Gagal memuat unit. Pastikan Anda login sebagai Owner.</p> : rows === null ? <p className="adm-note adm-pad">Memuat…</p> : (
          <DataTable rows={shown} rowKey={(r) => r.id} empty="Belum ada unit. Klik “Tambah Unit”." onRowClick={(r) => setEdit({ id: r.id, form: toForm(r) })} columns={[
            { key: "n", header: "Unit", render: (r) => <><strong>{r.name}</strong><small className="adm-sub">{r.image_url ? "Ada foto" : "Belum ada foto"}</small></> },
            { key: "p", header: "Plat", render: (r) => r.plate ?? "—" },
            { key: "t", header: "Transmisi", render: (r) => (r.transmission === "automatic" ? "Automatic" : "Manual") },
            { key: "c", header: "Kursi", render: (r) => r.seats },
            { key: "pr", header: "Harga/hari", align: "right", render: (r) => fmtRp(r.price_per_day) },
            { key: "d", header: "+ Sopir/hari", align: "right", render: (r) => fmtRp(r.driver_price_per_day) },
            { key: "s", header: "Status", render: (r) => <Badge tone={TONE[r.status]}>{STATUS_LABEL[r.status]}</Badge> },
            { key: "w", header: "Di website", render: (r) => (r.is_published && r.status === "available" ? <Badge tone="green">Tayang</Badge> : <Badge tone="gray">Tidak tayang</Badge>) },
          ]} />
        )}
      </Card>
      <p className="adm-foot">Unit tampil di website jika “Tampil di website” aktif dan statusnya Tersedia. Unit Perawatan atau Nonaktif otomatis disembunyikan.</p>
      {edit && f && (
        <Modal title={edit.id ? "Edit Unit" : "Tambah Unit"} onClose={() => setEdit(null)} footer={
          <>{edit.id && <Button variant="danger" onClick={remove}>Hapus</Button>}<span style={{ flex: 1 }} /><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button onClick={save} disabled={saving}>{saving ? "Menyimpan…" : "Simpan"}</Button></>
        }>
          <div className="adm-formgrid">
            <Field label="Nama unit" full><input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={80} placeholder="Toyota Avanza" /></Field>
            <Field label="Plat nomor" hint="Internal, tidak tampil di website."><input value={f.plate} onChange={(e) => set("plate", e.target.value)} maxLength={15} /></Field>
            <Field label="Tahun"><input type="number" value={f.year} onChange={(e) => set("year", e.target.value)} min={1990} max={2100} /></Field>
            <Field label="Transmisi"><select value={f.transmission} onChange={(e) => set("transmission", e.target.value as Form["transmission"])}><option value="manual">Manual</option><option value="automatic">Automatic</option></select></Field>
            <Field label="Jumlah kursi"><input type="number" value={f.seats} onChange={(e) => set("seats", e.target.value)} min={1} /></Field>
            <Field label="Harga sewa / hari (Rp)"><input type="number" value={f.price} onChange={(e) => set("price", e.target.value)} min={0} /></Field>
            <Field label="Tambahan sopir / hari (Rp)" hint="Hanya jasa sopir; di website diberi catatan belum termasuk bensin, tol, dll."><input type="number" value={f.driver} onChange={(e) => set("driver", e.target.value)} min={0} /></Field>
            <Field label="Status"><select value={f.status} onChange={(e) => set("status", e.target.value as Status)}><option value="available">Tersedia</option><option value="maintenance">Perawatan</option><option value="inactive">Nonaktif</option></select></Field>
            <Field label="Urutan tampil" hint="Angka kecil tampil lebih dulu."><input type="number" value={f.order} onChange={(e) => set("order", e.target.value)} /></Field>
            <ImageField label="Foto unit" hint="Foto asli unit, PNG/JPG/WebP maks 2 MB. Rasio ±2,2:1 (mis. 1000×460) paling pas." value={f.image} kind="vehicle" onChange={(u) => set("image", u)} />
            <Field label="Tampil di website" full><label className="adm-check"><input type="checkbox" checked={f.published} onChange={(e) => set("published", e.target.checked)} /> Tayangkan unit ini di katalog website</label></Field>
          </div>
        </Modal>
      )}
    </>
  );
}
