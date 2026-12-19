import { brand } from "../config/brand";
import { Icon, type IconName } from "./Icon";
import heroCar from "../assets/hero-car.webp";

const highlights: { icon: IconName; label: string }[] = [
  { icon: "calendar", label: "Unit Terawat" },
  { icon: "shield", label: "Aman & Terpercaya" },
  { icon: "zap", label: "Proses Cepat" },
];

export function HeroSection() {
  return (
    <section id="beranda" className="hero" aria-labelledby="hero-title">
      <div className="hero__stage">
      <div className="container hero__inner">
        <div className="hero__copy">
          <p className="eyebrow">Sewa mobil di {brand.brandName}</p>
          <h1 id="hero-title">Sewa Mobil Praktis &amp; Terpercaya</h1>
          <p className="hero__lead">
            Penuhi kebutuhan perjalanan Anda dengan pilihan unit yang nyaman, terawat, dan siap digunakan.
          </p>
          <ul className="highlights">
            {highlights.map((h) => (
              <li key={h.label}><span className="highlights__icon"><Icon name={h.icon} size={34} stroke={1.5} /></span><span>{h.label}</span></li>
            ))}
          </ul>
        </div>
      </div>
      <div className="hero__media">
        <img src={heroCar} alt="Contoh unit MPV hitam (gambar sementara)" width={1148} height={696} fetchPriority="high" />
      </div>
      </div>
    </section>
  );
}
