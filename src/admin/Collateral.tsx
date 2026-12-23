import { useState } from "react";
import { Button, Field, useToast } from "./ui";
import { patchRental, type Rental } from "./rentalStore";
import { fmtDT } from "./RentalForms";
import { saveDoc } from "../lib/docStore";
import { flowDb } from "../lib/api";
import { uploadAdminFile } from "./docAccess";

/** Pencatatan jaminan 1 sepeda motor untuk sewa lebih dari 3 hari. */
export function CollateralForm({ r }: { r: Rental }) {
  const toast = useToast();
  const col = r.collateral;
  const [edit, setEdit] = useState(!col);
  const [f, setF] = useState({ model: col?.model ?? "", plate: col?.plate ?? "", owner: col?.owner ?? "", condition: col?.condition ?? "", stnk: col?.stnkChecked ?? false });
  const [photo, setPhoto] = useState<File | null>(null);
  const set = (k: keyof typeof f, v: string | boolean) => setF((x) => ({ ...x, [k]: v }));

  async function save() {
    if (f.model.trim().length < 2) return toast("Isi merek dan tipe motor.");
    if (!/^[A-Za-z]{1,2}\s?\d{1,4}\s?[A-Za-z]{0,3}$/.test(f.plate.trim())) return toast("Format plat nomor belum benar (contoh: B 1234 XYZ).");
    if (f.owner.trim().length < 2) return toast("Isi nama pemilik di STNK.");
    if (!f.stnk) return toast("Centang bahwa STNK asli sudah diperiksa.");
    let photoPath = col?.photoPath;
    if (photo) {
      try { if (flowDb) photoPath = await uploadAdminFile(r.id, "collateral", photo); else await saveDoc(r.code, "collateral", photo); }
      catch { return toast("Foto gagal diunggah. Coba lagi atau simpan tanpa foto."); }
    }
    patchRental(r.id, {
      collateralRecorded: true,
      collateral: { model: f.model.trim(), plate: f.plate.trim().toUpperCase(), owner: f.owner.trim(), condition: f.condition.trim(), stnkChecked: true, photo: !!photo || !!col?.photo, photoPath, recordedAt: col?.recordedAt ?? new Date(Date.now() + 7 * 3600e3).toISOString().slice(0, 16), returnedAt: col?.returnedAt },
    }, `Jaminan motor dicatat: ${f.model.trim()} (${f.plate.trim().toUpperCase()}).`);
    setEdit(false); toast("Jaminan tersimpan.");
  }

  if (!edit && col) {
    return (
      <div className="adm-sec" style={{ marginTop: 10 }}>
        <h3>Jaminan motor</h3>
        <p style={{ margin: 0, fontSize: ".88rem" }}>{col.model} · <strong>{col.plate}</strong> · STNK a.n. {col.owner}{col.condition && <> · {col.condition}</>}</p>
        <p className="adm-sub" style={{ margin: "4px 0 8px" }}>Dicatat {fmtDT(col.recordedAt)}{col.photo ? " · ada foto" : ""}{col.returnedAt && <> · <strong>dikembalikan {fmtDT(col.returnedAt)}</strong></>}</p>
        {!col.returnedAt && r.status === "ready_for_handover" && <Button variant="outline" onClick={() => setEdit(true)}>Ubah</Button>}
      </div>
    );
  }
  return (
    <div className="adm-sec" style={{ marginTop: 10 }}>
      <h3>Catat jaminan motor</h3>
      <div className="adm-grid2">
        <Field label="Merek / tipe motor"><input value={f.model} onChange={(e) => set("model", e.target.value)} placeholder="Honda Beat 2020" /></Field>
        <Field label="Plat nomor"><input value={f.plate} onChange={(e) => set("plate", e.target.value)} placeholder="B 1234 XYZ" /></Field>
        <Field label="Nama pemilik di STNK" hint="Idealnya sama dengan penyewa. Jika berbeda, tanyakan hubungan dan catat di kondisi."><input value={f.owner} onChange={(e) => set("owner", e.target.value)} /></Field>
        <Field label="Kondisi motor" hint="Lecet, kerusakan, kunci cadangan, dll."><input value={f.condition} onChange={(e) => set("condition", e.target.value)} /></Field>
      </div>
      <Field label="Foto motor (opsional)"><input type="file" accept="image/*" onChange={(e) => setPhoto(e.target.files?.[0] ?? null)} /></Field>
      <label className="adm-check"><input type="checkbox" checked={f.stnk} onChange={(e) => set("stnk", e.target.checked)} /> STNK asli sudah diperiksa dan cocok dengan motor</label>
      <div className="adm-inline" style={{ marginTop: 8 }}><Button onClick={save}>Simpan jaminan</Button>{col && <Button variant="ghost" onClick={() => setEdit(false)}>Batal</Button>}</div>
    </div>
  );
}
