const rupiah = new Intl.NumberFormat("id-ID");

export const formatRupiah = (n: number): string => `Rp ${rupiah.format(Math.round(n))}`;

/** Normalisasi nomor Indonesia ke format 62xxxxxxxx. Mengembalikan null jika tidak valid. */
export function normalizePhone(raw: string): string | null {
  let d = raw.replace(/[^\d+]/g, "").replace(/^\+/, "");
  if (d.startsWith("0")) d = "62" + d.slice(1);
  else if (d.startsWith("8")) d = "62" + d;
  if (!/^628\d{7,12}$/.test(d)) return null;
  return d;
}
