import { useCallback, useEffect, useState } from "react";
import { BookingForm } from "./components/BookingForm";
import { VehicleCard } from "./components/VehicleCard";
import { VehicleModal } from "./components/VehicleModal";
import { IS_SAMPLE_DATA, vehicles } from "./data/vehicles.sample";
import { configuredNumber } from "./lib/whatsapp";
import type { ServiceCode } from "./types";

const WA = configuredNumber(import.meta.env.VITE_WHATSAPP_NUMBER);
const waLink = WA ? `https://wa.me/${WA}?text=${encodeURIComponent("Halo Garasi Perkasa, saya mau tanya sewa mobil.")}` : "#booking";

const readHash = () => new URLSearchParams(window.location.hash.replace(/^#/, "")).get("vehicle");

const FAQ = [
  ["Apa bedanya lepas kunci dan dengan driver?", "Lepas kunci: Anda mengemudi sendiri. Dengan driver: kami menyediakan pengemudi. Harga per hari berbeda dan ditampilkan di tiap unit."],
  ["Dokumen apa yang perlu disiapkan?", "Admin akan memintanya lewat WhatsApp setelah Anda mengirim form. Siapkan kartu identitas dan, untuk lepas kunci, SIM yang berlaku."],
  ["Apakah mengirim form berarti pesanan terkonfirmasi?", "Belum. Form membuka WhatsApp. Ketersediaan dan harga akhir dikonfirmasi admin, dan unit baru terjamin setelah ada konfirmasi dari kami."],
  ["Apakah harga sudah termasuk BBM dan tol?", "Belum. Harga adalah tarif sewa per hari. BBM, tol, parkir, dan biaya tambahan lain ditanggung penyewa kecuali disepakati lain."],
];

export default function App() {
  const [openSlug, setOpenSlug] = useState<string | null>(readHash());
  const [preset, setPreset] = useState<{ slug: string; service: ServiceCode; nonce: number } | null>(null);

  useEffect(() => {
    const onHash = () => setOpenSlug(readHash());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, []);

  const open = (slug: string) => {
    window.history.pushState(null, "", `#vehicle=${slug}`);
    setOpenSlug(slug);
  };
  const close = useCallback(() => {
    window.history.pushState(null, "", window.location.pathname + window.location.search);
    setOpenSlug(null);
  }, []);
  const book = (slug: string, service: ServiceCode) => {
    setPreset({ slug, service, nonce: Date.now() });
    close();
    requestAnimationFrame(() => document.getElementById("booking")?.scrollIntoView({ behavior: "smooth" }));
  };

  const current = vehicles.find((v) => v.slug === openSlug) ?? null;

  return (
    <>
      {IS_SAMPLE_DATA && <div className="sample-banner">Data contoh: unit dan harga di halaman ini belum final.</div>}
      <header className="header">
        <a className="brand" href="#top">
          <span className="brand-mark" aria-hidden="true">GP</span> Garasi Perkasa
        </a>
        <nav aria-label="Navigasi utama">
          <a href="#unit">Unit</a>
          <a href="#cara">Cara pesan</a>
          <a href="#faq">FAQ</a>
        </nav>
        <a className="btn btn-wa btn-sm" href={waLink} target="_blank" rel="noopener noreferrer">
          WhatsApp
        </a>
      </header>
      <main id="top">
        <section className="hero">
          <div className="hero-inner">
            <p className="eyebrow">Rental mobil · Garasi Perkasa</p>
            <h1>Sewa mobil mudah, harga jelas sejak awal</h1>
            <p className="lead">Pilih unit, lihat harga mulai dari, lepas kunci atau dengan driver. Pesan lewat WhatsApp, admin kami bantu sampai selesai.</p>
            <div className="hero-actions">
              <a className="btn btn-primary" href="#unit">Lihat unit</a>
              <a className="btn btn-ghost" href="#booking">Pesan sekarang</a>
            </div>
          </div>
        </section>

        <section id="unit" className="section">
          <h2>Pilih unit</h2>
          <p className="section-sub">Harga per hari. Pilih lepas kunci atau dengan driver saat memesan.</p>
          <div className="grid">
            {vehicles.map((v) => (
              <VehicleCard key={v.slug} v={v} onOpen={open} />
            ))}
          </div>
        </section>

        <section id="cara" className="section section-alt">
          <h2>Cara pesan</h2>
          <ol className="steps">
            <li><strong>Pilih unit &amp; tanggal</strong><span>Lihat harga, isi form singkat.</span></li>
            <li><strong>Kirim lewat WhatsApp</strong><span>Form membuka chat dengan data terisi dan kode pesanan.</span></li>
            <li><strong>Kirim dokumen &amp; konfirmasi</strong><span>Admin meminta dokumen dan mengonfirmasi ketersediaan serta harga akhir.</span></li>
            <li><strong>Ambil atau diantar</strong><span>Serah terima unit sesuai kesepakatan.</span></li>
          </ol>
        </section>

        <section id="booking" className="section">
          <h2>Form pemesanan</h2>
          <p className="section-sub">Data Anda dikirim lewat WhatsApp ke admin. Pesanan baru terkonfirmasi setelah admin membalas.</p>
          <BookingForm vehicles={vehicles} preset={preset} />
        </section>

        <section id="faq" className="section section-alt">
          <h2>Pertanyaan umum</h2>
          <div className="faq">
            {FAQ.map(([q, a]) => (
              <details key={q}>
                <summary>{q}</summary>
                <p>{a}</p>
              </details>
            ))}
          </div>
        </section>
      </main>
      <footer className="footer">
        <p><strong>Garasi Perkasa</strong> · bagian dari ekosistem Perkasa Motors</p>
        <p className="fine">Harga dan ketersediaan dapat berubah; konfirmasi akhir oleh admin.</p>
      </footer>
      {current && <VehicleModal v={current} onClose={close} onBook={book} />}
    </>
  );
}
