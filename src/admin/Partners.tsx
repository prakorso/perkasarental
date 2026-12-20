import { useCallback, useEffect, useState } from "react";
import { supabase } from "./supabase";
import { Badge, Button, Field, Modal, useToast } from "./ui";

export interface Partner { id: string; name: string; whatsapp: string | null; notes: string | null; is_active: boolean }

/** Kelola pemilik unit rekanan (rent-to-rent). Hanya Owner (RLS). */
export function PartnersModal({ onClose, onChanged }: { onClose: () => void; onChanged: () => void }) {
  const toast = useToast();
  const [rows, setRows] = useState<Partner[]>([]);
  const [edit, setEdit] = useState<{ id: string | null; name: string; whatsapp: string; notes: string; active: boolean } | null>(null);

  const load = useCallback(async () => {
    const { data } = await supabase!.from("partners").select("*").order("name");
    setRows((data as Partner[]) ?? []);
  }, []);
  useEffect(() => { void load(); }, [load]);

  async function save() {
    if (!edit) return;
    if (edit.name.trim().length < 2) return toast("Nama rekanan minimal 2 karakter.");
    const payload = { name: edit.name.trim(), whatsapp: edit.whatsapp.trim() || null, notes: edit.notes.trim() || null, is_active: edit.active };
    const { error } = edit.id ? await supabase!.from("partners").update(payload).eq("id", edit.id) : await supabase!.from("partners").insert(payload);
    if (error) return toast("Gagal menyimpan: periksa nomor WhatsApp (angka, +, spasi, tanda hubung).");
    toast("Rekanan tersimpan."); setEdit(null); void load(); onChanged();
  }
  async function remove(p: Partner) {
    if (!window.confirm(`Hapus rekanan “${p.name}”?`)) return;
    const { error } = await supabase!.from("partners").delete().eq("id", p.id);
    if (error) return toast(error.code === "23503" ? "Rekanan masih punya unit. Nonaktifkan saja." : "Gagal menghapus.");
    toast("Rekanan dihapus."); void load(); onChanged();
  }

  return (
    <Modal title="Rekanan (pemilik unit)" onClose={onClose} footer={<><span style={{ flex: 1 }} /><Button variant="outline" onClick={onClose}>Tutup</Button></>}>
      {edit ? (
        <div className="adm-formgrid">
          <Field label="Nama pemilik / rekanan" full><input value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} maxLength={100} /></Field>
          <Field label="WhatsApp"><input value={edit.whatsapp} onChange={(e) => setEdit({ ...edit, whatsapp: e.target.value })} inputMode="tel" /></Field>
          <Field label="Aktif"><label className="adm-check"><input type="checkbox" checked={edit.active} onChange={(e) => setEdit({ ...edit, active: e.target.checked })} /> Rekanan aktif</label></Field>
          <Field label="Catatan" full hint="Kesepakatan umum, jam hubung, dll. Jangan isi nomor rekening atau data pribadi sensitif."><textarea rows={3} value={edit.notes} onChange={(e) => setEdit({ ...edit, notes: e.target.value })} maxLength={1000} /></Field>
          <div style={{ gridColumn: "1 / -1", display: "flex", gap: 8 }}><Button onClick={save}>Simpan</Button><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button></div>
        </div>
      ) : (
        <>
          <Button icon="plus" onClick={() => setEdit({ id: null, name: "", whatsapp: "", notes: "", active: true })}>Tambah Rekanan</Button>
          <ul className="adm-partners">
            {rows.length === 0 && <li className="adm-note">Belum ada rekanan.</li>}
            {rows.map((p) => (
              <li key={p.id}>
                <span><strong>{p.name}</strong> {!p.is_active && <Badge>Nonaktif</Badge>}<small className="adm-sub">{p.whatsapp ?? "Tanpa nomor"}</small></span>
                <span><Button variant="outline" onClick={() => setEdit({ id: p.id, name: p.name, whatsapp: p.whatsapp ?? "", notes: p.notes ?? "", active: p.is_active })}>Edit</Button> <Button variant="ghost" onClick={() => remove(p)}>Hapus</Button></span>
              </li>
            ))}
          </ul>
        </>
      )}
    </Modal>
  );
}
