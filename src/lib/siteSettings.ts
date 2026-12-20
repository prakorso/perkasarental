import { brand } from "../config/brand";

interface Remote {
  brand_name?: string | null; tagline?: string | null; logo_url?: string | null; whatsapp?: string | null;
  email?: string | null; location?: string | null; instagram_url?: string | null; tiktok_url?: string | null;
  website_url?: string | null; hero_title?: string | null; hero_description?: string | null; hero_image_url?: string | null;
}

const url = import.meta.env.VITE_SUPABASE_URL as string | undefined;
const key = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY as string | undefined;

/** Terapkan pengaturan dari database ke objek `brand`. Nilai kosong = pakai bawaan di brand.ts. */
export function applySiteSettings(r: Remote) {
  const t = (v?: string | null) => (v && v.trim() ? v.trim() : null);
  brand.brandName = t(r.brand_name) ?? brand.brandName;
  brand.brandTagline = t(r.tagline) ?? brand.brandTagline;
  const logo = t(r.logo_url);
  if (logo) { brand.brandLogo = logo; brand.brandLogoInverse = logo; }
  const wa = t(r.whatsapp);
  if (wa) {
    brand.contactWhatsApp = wa;
    let d = wa.replace(/\D/g, "");
    if (d.startsWith("0")) d = "62" + d.slice(1);
    brand.contactWhatsAppDigits = /^62\d{7,13}$/.test(d) ? d : "";
  }
  brand.brandEmail = t(r.email) ?? brand.brandEmail;
  brand.brandLocation = t(r.location) ?? brand.brandLocation;
  brand.heroTitle = t(r.hero_title) ?? brand.heroTitle;
  brand.heroDescription = t(r.hero_description) ?? brand.heroDescription;
  brand.heroImage = t(r.hero_image_url) ?? brand.heroImage;
  const links: Record<string, string | null> = { Instagram: t(r.instagram_url), TikTok: t(r.tiktok_url), Website: t(r.website_url) };
  brand.socialLinks = brand.socialLinks.map((s) => ({ ...s, href: links[s.label] ?? s.href }));
  document.title = brand.heroTitle;
}

/** Ambil pengaturan publik (RPC). Gagal/timeout = diam-diam pakai bawaan. */
export async function loadSiteSettings(timeoutMs = 1500) {
  if (!url || !key) return;
  try {
    const res = await fetch(`${url}/rest/v1/rpc/get_site_settings`, {
      method: "POST", headers: { apikey: key, Authorization: `Bearer ${key}`, "Content-Type": "application/json" }, body: "{}",
      signal: AbortSignal.timeout(timeoutMs),
    });
    if (res.ok) { const j = await res.json(); if (j && typeof j === "object") applySiteSettings(j as Remote); }
  } catch { /* pakai bawaan */ }
}
