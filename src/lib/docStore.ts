/**
 * Penyimpanan file dokumen untuk PROTOTIPE (IndexedDB di browser ini) agar admin bisa melihat KTP/KK/SIM yang diunggah.
 * Di Fase 8 diganti bucket Supabase privat dengan link berumur pendek; antarmuka (simpan/ambil/hapus) sengaja sama.
 */
const DB = "perkasa-docs", STORE = "files";
function open(): Promise<IDBDatabase> {
  return new Promise((res, rej) => {
    const r = indexedDB.open(DB, 1);
    r.onupgradeneeded = () => r.result.createObjectStore(STORE);
    r.onsuccess = () => res(r.result); r.onerror = () => rej(r.error);
  });
}
const key = (code: string, kind: string) => `${code}/${kind}`;
export async function saveDoc(code: string, kind: string, file: Blob): Promise<void> {
  const db = await open();
  await new Promise<void>((res, rej) => { const t = db.transaction(STORE, "readwrite"); t.objectStore(STORE).put(file, key(code, kind)); t.oncomplete = () => res(); t.onerror = () => rej(t.error); });
}
export async function getDoc(code: string, kind: string): Promise<Blob | null> {
  try {
    const db = await open();
    return await new Promise((res, rej) => { const q = db.transaction(STORE).objectStore(STORE).get(key(code, kind)); q.onsuccess = () => res((q.result as Blob) ?? null); q.onerror = () => rej(q.error); });
  } catch { return null; }
}
