import { Icon, type IconName } from "./Icon";

const items: { icon: IconName; title: string; text: string }[] = [
  { icon: "car", title: "Unit Siap Digunakan", text: "Kendaraan bersih dan dicek sebelum diserahkan." },
  { icon: "wrench", title: "Perawatan Berkala", text: "Servis rutin supaya perjalananmu tetap nyaman." },
  { icon: "reply", title: "Dibantu Tim Kami", text: "Tanya ketersediaan dan harga lewat WhatsApp." },
  { icon: "lock", title: "Proses Jelas", text: "Estimasi harga dan ketentuan disampaikan sejak awal." },
];

export function ServiceAdvantages() {
  return (
    <section className="section advantages" aria-labelledby="adv-title">
      <div className="container">
        <h2 id="adv-title">Kenapa Perkasa Rent</h2>
        <ul className="adv-grid">
          {items.map((i) => (
            <li key={i.title}>
              <span className="adv__icon"><Icon name={i.icon} size={28} stroke={1.6} /></span>
              <h3>{i.title}</h3>
              <p>{i.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
