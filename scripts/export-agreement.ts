import { writeFileSync } from "node:fs";
import { AGREEMENT_VERSION, agreementSections } from "../src/lib/agreement";

const mk = (days: number) => agreementSections({
  code: "RN-XXXX", customerName: "[Nama penyewa]", customerCode: "CUS-XXXX", whatsapp: "[08xx]", unitName: "[Unit]", service: "self_drive",
  startAt: "2027-01-01T09:00", endAt: `2027-01-0${1 + days}T09:00`, dailyRate: 500000, driverRate: 0, address: "[Alamat antar/jemput]", distanceKm: null, deliveryFee: null,
});
const render = (s: ReturnType<typeof mk>) => s.map((x, i) => `### ${i + 1}. ${x.title}\n\n${x.paragraphs.map((p) => `- ${p}`).join("\n")}`).join("\n\n");
const out = `# Surat Pernyataan dan Syarat Sewa — Perkasa Rent (${AGREEMENT_VERSION})

> **DRAF UNTUK DIREVIEW. Belum ditinjau pihak hukum.** Dihasilkan otomatis dari \`src/lib/agreement.ts\` (jalankan \`npx vite-node scripts/export-agreement.ts\`). Angka tarif di contoh hanyalah ilustrasi.

## Titik yang perlu keputusan Owner / ahli hukum

Lihat bagian "Pertanyaan untuk reviewer" di bawah.

## Versi A — sewa 3 hari atau kurang

${render(mk(2))}

## Versi B — sewa lebih dari 3 hari (jaminan motor wajib)

${render(mk(4))}

## Pertanyaan untuk reviewer (belum ada jawaban)

1. Apakah klausul denda keterlambatan (toleransi 30 menit, 10% tarif harian per jam, ≥6 jam = +1 hari) sah dan wajar? Apakah perlu dinyatakan sebagai "denda" atau "biaya tambahan sewa"?
2. Jaminan 1 sepeda motor untuk sewa >3 hari: bolehkah ditahan bila penyewa belum menyelesaikan kewajiban? Perlu dokumen serah-terima jaminan terpisah (BPKB/STNK/nomor polisi/foto)?
3. Tanggung jawab kerusakan/kehilangan: apakah unit diasuransikan, dan berapa batas tanggung jawab penyewa? (Belum ditentukan Owner.)
4. Kebijakan pembatalan dan pengembalian dana: belum ada ketentuan, **sengaja tidak dimasukkan**.
5. Kebijakan bahan bakar (kembali penuh atau tidak), batas wilayah pemakaian, batas kilometer: belum ada ketentuan.
6. Pengadilan negeri domisili untuk sengketa: belum ditetapkan.
7. Pengelolaan data pribadi (KTP/KK/SIM): lama penyimpanan dan dasar persetujuan menurut UU Pelindungan Data Pribadi; perlu kebijakan privasi terpisah.
8. Apakah tanda tangan digambar di layar + hash + waktu + perangkat cukup sebagai bukti, atau perlu tanda tangan elektronik tersertifikasi?
9. Sewa unit milik mitra (rent-to-rent): perlu klausul tersendiri? Identitas mitra sengaja tidak tampil di surat.
`;
writeFileSync("docs/legal/SURAT_PERNYATAAN_DRAFT.md", out);
console.log("ok");
