/**
 * Konfigurasi brand — SATU-SATUNYA tempat identitas brand didefinisikan.
 * Branding belum final: semua nilai di bawah ini PLACEHOLDER sementara.
 * Ganti nilai di sini (dan file logo di `brandLogo`) tanpa menyentuh komponen.
 */
export interface SocialLink {
  label: string;
  /** Kunci ikon: "instagram" | "tiktok" | "website" */
  icon: "instagram" | "tiktok" | "website";
  /** "#" = belum diisi (placeholder). */
  href: string;
}

export interface BrandConfig {
  brandName: string;
  /** URL/aset gambar logo. `null` = tampilkan placeholder berbasis teks dari brandName. */
  brandLogo: string | null;
  brandTagline: string;
  /** Judul, deskripsi, dan foto hero. `null` pada foto = pakai gambar bawaan. */
  heroTitle: string;
  heroDescription: string;
  heroImage: string | null;
  /** Teks nomor yang ditampilkan. Placeholder, BUKAN nomor asli. */
  contactWhatsApp: string;
  /** Hanya digit internasional (mis. "628…") untuk tautan; kosong = tampilkan teks saja. */
  contactWhatsAppDigits: string;
  brandEmail: string;
  brandLocation: string;
  socialLinks: SocialLink[];
  privacyHref: string;
  termsHref: string;
}

export const brand: BrandConfig = {
  brandName: "Garasi Perkasa", // nama kerja sementara — belum final
  brandLogo: null,
  brandTagline: "Layanan sewa mobil terpercaya untuk berbagai kebutuhan perjalanan Anda.",
  heroTitle: "Sewa Mobil Praktis & Terpercaya",
  heroDescription: "Penuhi kebutuhan perjalanan Anda dengan pilihan unit yang nyaman, terawat, dan siap digunakan.",
  heroImage: null,
  contactWhatsApp: "0812 3456 7890", // placeholder
  contactWhatsAppDigits: "",
  brandEmail: "info@example.com", // placeholder (domain reserved)
  brandLocation: "Jakarta, Indonesia", // placeholder
  socialLinks: [
    { label: "Instagram", icon: "instagram", href: "#" },
    { label: "TikTok", icon: "tiktok", href: "#" },
    { label: "Website", icon: "website", href: "#" },
  ],
  privacyHref: "#",
  termsHref: "#",
};
