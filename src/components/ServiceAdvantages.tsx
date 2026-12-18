import { Icon, type IconName } from "./Icon";

const items: { icon: IconName; title: string; text: string }[] = [
  { icon: "car", title: "Unit Siap Digunakan", text: "Kendaraan bersih dan sudah dicek sebelum diserahkan." },
  { icon: "wrench", title: "Perawatan Berkala", text: "Servis rutin agar perjalanan Anda tetap nyaman." },
  { icon: "reply", title: "Respons Cepat", text: "Tim kami menanggapi permintaan Anda dengan sigap." },
  { icon: "lock", title: "Transaksi Aman", text: "Proses sewa yang jelas dan transparan." },
];

export function ServiceAdvantages() {
  return (
    <section className="section advantages" aria-labelledby="adv-title">
      <div className="container">
        <h2 id="adv-title">Keunggulan Layanan Kami</h2>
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
