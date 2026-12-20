import type { Vehicle } from "../data/vehicles";
import { formatRupiah } from "../lib/format";
import { Icon } from "./Icon";

export function VehicleCard({ vehicle, onSelect }: { vehicle: Vehicle; onSelect: (id: string) => void }) {
  return (
    <li>
      <button type="button" className="vcard"
        onClick={() => onSelect(vehicle.id)}>
        <span className="vcard__img">{vehicle.image ? <img className={/^https?:/.test(vehicle.image) ? "vcard__photo" : undefined} src={vehicle.image} alt="" loading="lazy" width={356} height={164} /> : <span className="vcard__noimg"><Icon name="car" size={40} stroke={1.4} />Foto segera hadir</span>}</span>
        <span className="vcard__name">{vehicle.name}</span>
        <span className="vcard__specs">
          <span><Icon name="user" size={16} /> {vehicle.seats} Kursi</span>
          <span><Icon name="gear" size={16} /> {vehicle.transmission}</span>
        </span>
        <span className="vcard__foot">
          <span>
            <span className="vcard__from">Mulai dari</span>
            <span className="vcard__price">{formatRupiah(vehicle.pricePerDay)} <small>/ hari</small></span>
          </span>
          <span className="vcard__action" aria-hidden="true">
            Pilih <Icon name="arrow" size={16} />
          </span>
        </span>
        <span className="sr-only">Pilih unit ini dan lanjut ke form permintaan sewa</span>
      </button>
    </li>
  );
}
