import type { Vehicle } from "../data/vehicles";
import { formatRupiah } from "../lib/format";
import { Icon } from "./Icon";

export function VehicleCard({ vehicle, selected, onSelect }: { vehicle: Vehicle; selected: boolean; onSelect: (id: string) => void }) {
  return (
    <li>
      <button type="button" className={`vcard${selected ? " vcard--selected" : ""}`} aria-pressed={selected}
        onClick={() => onSelect(vehicle.id)}>
        <span className="vcard__img"><img src={vehicle.image} alt="" loading="lazy" width={356} height={164} /></span>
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
            {selected ? <><Icon name="check" size={16} stroke={2.2} /> Dipilih</> : <>Pilih <Icon name="arrow" size={16} /></>}
          </span>
        </span>
        <span className="sr-only">{selected ? "Unit dipilih untuk form permintaan sewa" : "Pilih unit ini untuk form permintaan sewa"}</span>
      </button>
    </li>
  );
}
