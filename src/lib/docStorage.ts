/**
 * Penyimpanan dokumen customer di bucket PRIVAT "rental-docs" (Fase 8b).
 * Customer hanya boleh mengunggah ke folder bertoken miliknya; membaca hanya lewat admin (tautan bertanda tangan).
 * Aturan nama file di sini HARUS sama dengan fungsi database can_upload_rental_doc().
 */
export const DOC_KINDS = ["ktp", "kk", "sim"] as const;
export type DocKind = (typeof DOC_KINDS)[number];
export const DOC_MAX_BYTES = 5 * 1024 * 1024;
export const DOC_MIME: Record<string, string> = { "image/jpeg": "jpg", "image/png": "png", "image/webp": "webp", "application/pdf": "pdf" };
const PATH_RE = /^[0-9a-f]{32}\/(ktp|kk|sim)-[0-9a-f]{8}\.(jpg|png|webp|pdf)$/;

const randHex = (bytes: number) => [...crypto.getRandomValues(new Uint8Array(bytes))].map((b) => b.toString(16).padStart(2, "0")).join("");

export const docPath = (token: string, kind: DocKind, mime: string): string | null => {
  const ext = DOC_MIME[mime]; if (!ext || !/^[0-9a-f]{32}$/.test(token)) return null;
  return `${token}/${kind}-${randHex(4)}.${ext}`;
};
export const isValidDocPath = (p: string): boolean => PATH_RE.test(p);
export const docFileError = (f: { type: string; size: number }): string | null =>
  !DOC_MIME[f.type] ? "Format harus JPG, PNG, WEBP, atau PDF." : f.size > DOC_MAX_BYTES ? "Ukuran file maksimal 5 MB." : f.size === 0 ? "File kosong." : null;

const URL_ = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Unggah satu dokumen customer. Mengembalikan path yang disimpan; melempar Error berpesan ramah bila gagal. */
export async function uploadCustomerDoc(token: string, kind: DocKind, file: File): Promise<string> {
  const bad = docFileError(file); if (bad) throw new Error(bad);
  const path = docPath(token, kind, file.type); if (!path) throw new Error("Tautan form tidak valid.");
  if (!URL_ || !KEY) throw new Error("Penyimpanan belum dikonfigurasi.");
  const res = await fetch(`${URL_}/storage/v1/object/rental-docs/${path}`, {
    method: "POST", headers: { apikey: KEY, Authorization: `Bearer ${KEY}`, "Content-Type": file.type, "x-upsert": "false" }, body: file,
  });
  if (!res.ok) throw new Error(res.status === 400 || res.status === 403 ? "Unggah ditolak. Tautan form mungkin sudah tidak berlaku." : "Gagal mengunggah. Coba lagi.");
  return path;
}
