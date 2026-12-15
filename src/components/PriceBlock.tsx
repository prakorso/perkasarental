import { SERVICE_LABEL, type ServiceCode, type Vehicle } from "../types";
import { formatRupiah } from "../lib/format";
import { enabledServices, startingPrice } from "../lib/pricing";

export function StartingPrice({ v }: { v: Vehicle }) {
  const p = startingPrice(v);
  if (p === null) return <p className="price-from muted">Hubungi kami untuk harga</p>;
  return (
    <p className="price-from">
      <span>Mulai dari</span> <strong>{formatRupiah(p)}</strong>
      <span>/hari</span>
    </p>
  );
}

export function ServicePrices({ v }: { v: Vehicle }) {
  const services = enabledServices(v);
  return (
    <ul className="service-prices">
      {(["self_drive", "with_driver"] as ServiceCode[]).map((s) => {
        const on = services.includes(s);
        return (
          <li key={s} className={on ? "" : "off"}>
            <span>{SERVICE_LABEL[s]}</span>
            <strong>{on ? `${formatRupiah(v.services[s].pricePerDay)}/hari` : "Tidak tersedia"}</strong>
          </li>
        );
      })}
    </ul>
  );
}
