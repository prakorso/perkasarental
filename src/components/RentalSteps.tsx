import { brand } from "../config/brand";
import { Icon, type IconName } from "./Icon";

const steps: { icon: IconName; title: string; text: string }[] = [
  { icon: "car", title: "1. Isi Form Permintaan", text: "Lengkapi data permintaan sewa kendaraan." },
  { icon: "chat", title: "2. Konfirmasi Tim Kami", text: "Tim kami akan menghubungi Anda via WhatsApp." },
  { icon: "key", title: "3. Unit Siap Digunakan", text: "Setelah konfirmasi, Anda siap menggunakan kendaraan." },
];

export function RentalSteps() {
  return (
    <section id="cara-sewa" className="section steps" aria-labelledby="steps-title">
      <div className="container">
        <h2 id="steps-title">Cara Sewa di {brand.brandName}</h2>
        <p className="section__sub">Proses sewa yang simple dan cepat.</p>
        <ol className="steps__list">
          {steps.map((s, i) => (
            <li key={s.title}>
              <span className="steps__icon"><Icon name={s.icon} size={28} stroke={1.6} /></span>
              <span><strong>{s.title}</strong><span className="steps__text">{s.text}</span></span>
              {i < steps.length - 1 && <span className="steps__arrow" aria-hidden="true"><Icon name="arrow" size={24} stroke={1.4} /></span>}
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
