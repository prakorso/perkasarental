import { useState, type ChangeEvent } from "react";
import { supabase } from "./supabase";
import { Field, useToast } from "./ui";

const MAX_BYTES = 2 * 1024 * 1024;
const TYPES: Record<string, string> = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" };

export function ImageField({ label, hint, value, kind, onChange }: { label: string; hint: string; value: string; kind: string; onChange: (url: string) => void }) {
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
    toast("Gambar terunggah. Klik Simpan agar tampil di website.");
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

