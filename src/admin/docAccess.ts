import { supabase } from "./supabase";

/** Tautan baca sementara (5 menit) untuk dokumen privat. Hanya Owner yang lolos kebijakan database. */
export async function signedDocUrl(path: string, seconds = 300): Promise<string | null> {
  const { data, error } = await supabase!.storage.from("rental-docs").createSignedUrl(path, seconds);
  return error ? null : data.signedUrl;
}

/** Unggah file admin (tanda tangan, foto jaminan) ke folder admin/<booking>. */
export async function uploadAdminFile(bookingId: string, name: string, blob: Blob): Promise<string> {
  const ext = blob.type === "image/png" ? "png" : blob.type === "image/webp" ? "webp" : "jpg";
  const path = `admin/${bookingId}/${name}-${crypto.randomUUID().slice(0, 8)}.${ext}`;
  const { error } = await supabase!.storage.from("rental-docs").upload(path, blob, { contentType: blob.type, upsert: false });
  if (error) throw new Error("Gagal menyimpan file.");
  return path;
}
