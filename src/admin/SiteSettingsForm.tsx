import { useEffect, useState, type ChangeEvent } from "react";
import { supabase } from "./supabase";
import { Card, Field, useToast } from "./ui";

/** Bentuk baris `site_settings` (kolom snake_case persis seperti di database). */
interface Row {
  brand_name: string; tagline: string; logo_url: string; whatsapp: string; email: string; location: string;
  instagram_url: string; tiktok_url: string; website_url: string; hero_title: string; hero_description: string; hero_image_url: string;
}
const empty: Row = { brand_name: "", tagline: "", logo_url: "", whatsapp: "", email: "", location: "", instagram_url: "", tiktok_url: "", website_url: "", hero_title: "", hero_description: "", hero_image_url: "" };
const MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

function ImageField({ label, hint, value, kind, onChange }: { label: string; hint: string; value: string; kind: string; onChange: (url: string) => void }) {
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  async function pick(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]; e.target.value = "";
    if (!file || !supabase) return;
    const ext = TYPES[file.type];
    if (!ext) return toast("Format harus PNG, JPG, atau WebP.");
    if (file.size > MAX_BYTES) return toast("Ukuran file maksimal 2 MB.");
    setBusy(true);
    const path = `${kind}-${Date.now()}.${ext}`;
    const { error } = await supabase.storage.from("site-assets").upload(path, file, { contentType: file.type, cacheControl: "31536000" });
    setBusy(false);
    if (error) return toast("Gagal mengunggah: " + error.message);
    onChange(supabase.storage.from("site-assets").getPublicUrl(path).data.publicUrl);
    toast("Gambar terunggah. Klik “Simpan Tampilan” agar tampil di website.");
  }
  return (
    <Field label={label} hint={hint} full>
      <div className="adm-upload">
        {value ? <img src={value} alt="" className="adm-upload__thumb" /> : <span className="adm-upload__thumb adm-upload__thumb--empty">Bawaan</span>}
        <label className="adm-btn adm-btn--ghost">{busy ? "Mengunggah…" : value ? "Ganti gambar" : "Unggah gambar"}
          <input type="file" accept="image/png,image/jpeg,image/webp" onChange={pick} disabled={busy} hidden />
        </label>
        {value && <button type="button" className="adm-btn adm-btn--ghost" onClick={() => onChange("")}>Pakai bawaan</button>}
      </div>
    </Field>
  );
}

export function SiteSettingsForm() {
  const toast = useToast();
  const [v, setV] = useState<Row>(empty);
  const [state, setState] = useState<"loading" | "ready" | "saving" | "error">("loading");
  const set = (k: keyof Row) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => setV((p) => ({ ...p, [k]: e.target.value }));

  useEffect(() => {
    supabase!.from("site_settings").select("*").maybeSingle().then(({ data, error }) => {
      if (error || !data) return setState("error");
      const next = { ...empty };
      for (const k of Object.keys(empty) as (keyof Row)[]) next[k] = (data[k] as string | null) ?? "";
      setV(next); setState("ready");
    });
  }, []);

  async function save() {
    setState("saving");
    const payload: Record<string, string | null> = {};
    for (const k of Object.keys(v) as (keyof Row)[]) payload[k] = v[k].trim() === "" ? null : v[k].trim();
    payload.brand_name = payload.brand_name ?? "Perkasa Rent";
    const { error } = await supabase!.from("site_settings").update({ ...payload, updated_at: new Date().toISOString() }).eq("id", true);
    setState("ready");
    toast(error ? "Gagal menyimpan: periksa isian (URL harus diawali https://, email valid)." : "Tersimpan. Website menampilkan perubahan pada muat ulang berikutnya.");
  }

  if (state === "loading") return <Card title="Tampilan Website"><p className="adm-note">Memuat…</p></Card>;
  if (state === "error") return <Card title="Tampilan Website"><p className="adm-note">Gagal memuat pengaturan. Pastikan Anda login sebagai Owner.</p></Card>;
  const dis = state === "saving";
  return (
    <>
      <Card title="Identitas & Kontak (tampil di website)">
        <div className="adm-formgrid">
          <Field label="Nama brand"><input value={v.brand_name} onChange={set("brand_name")} maxLength={60} required /></Field>
          <Field label="Tagline" hint="Tampil di footer."><input value={v.tagline} onChange={set("tagline")} maxLength={200} /></Field>
          <ImageField label="Logo" hint="PNG/JPG/WebP, maks 2 MB. Disarankan latar transparan, tinggi ±40px. Kosong = badge huruf bawaan." value={v.logo_url} kind="logo" onChange={(u) => setV((p) => ({ ...p, logo_url: u }))} />
          <Field label="WhatsApp" hint="Mis. 0812 3456 7890 — jadi tautan wa.me."><input value={v.whatsapp} onChange={set("whatsapp")} inputMode="tel" /></Field>
          <Field label="Email"><input type="email" value={v.email} onChange={set("email")} maxLength={120} /></Field>
          <Field label="Lokasi" full><input value={v.location} onChange={set("location")} maxLength={160} /></Field>
          <Field label="Instagram (URL)"><input value={v.instagram_url} onChange={set("instagram_url")} placeholder="https://instagram.com/…" /></Field>
          <Field label="TikTok (URL)"><input value={v.tiktok_url} onChange={set("tiktok_url")} placeholder="https://tiktok.com/@…" /></Field>
          <Field label="Website (URL)" full><input value={v.website_url} onChange={set("website_url")} placeholder="https://…" /></Field>
        </div>
      </Card>
      <Card title="Hero (banner utama)">
        <div className="adm-formgrid">
          <Field label="Judul" full hint="Maks 90 karakter."><input value={v.hero_title} onChange={set("hero_title")} maxLength={90} placeholder="Perjalanan berikutnya mulai dari sini." /></Field>
          <Field label="Deskripsi" full hint="Maks 280 karakter."><textarea rows={3} value={v.hero_description} onChange={set("hero_description")} maxLength={280} /></Field>
          <ImageField label="Foto hero" hint="PNG/JPG/WebP, maks 2 MB. Rasio ±16:10 (mis. 1148×696) paling pas; bagian tepi kiri terpotong miring." value={v.hero_image_url} kind="hero" onChange={(u) => setV((p) => ({ ...p, hero_image_url: u }))} />
        </div>
        <p className="adm-note">Kolom yang dikosongkan memakai nilai bawaan dari kode. Daftar unit, harga, dan foto unit akan dikelola dari modul Unit setelah Tahap 3.</p>
      </Card>
      <div className="adm-formbar"><span style={{ flex: 1 }} /><button type="button" className="adm-btn adm-btn--primary" disabled={dis} onClick={save}>{dis ? "Menyimpan…" : "Simpan Tampilan"}</button></div>
    </>
  );
}
