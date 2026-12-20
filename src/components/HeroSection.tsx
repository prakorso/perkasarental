import { brand } from "../config/brand";
import { Icon, type IconName } from "./Icon";
import heroCar from "../assets/hero-car.webp";

const highlights: { icon: IconName; label: string }[] = [
  { icon: "calendar", label: "Cek Ketersediaan" },
  { icon: "shield", label: "Estimasi Harga Jelas" },
  { icon: "zap", label: "Proses Mudah" },
];

export function HeroSection() {
  return (
    <section id="beranda" className="hero" aria-labelledby="hero-title">
      <div className="hero__stage">
      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="eyebrow">Sewa mobil di {brand.brandName}</p>
          <h1 id="hero-title">{brand.heroTitle}</h1>
          <p className="hero__lead">{brand.heroDescription}</p>
          <ul className="highlights">
            {highlights.map((h) => (
              <li key={h.label}><span className="highlights__icon"><Icon name={h.icon} size={34} stroke={1.5} /></span><span>{h.label}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="hero__media">
        <img src={brand.heroImage ?? heroCar} alt={brand.heroImage ? `Unit ${brand.brandName}` : "Contoh unit MPV hitam (gambar sementara)"} width={1148} height={696} fetchPriority="high" />
      </div>
      </div>
    </section>
  );
}
