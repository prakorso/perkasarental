import type { Vehicle } from "../types";
import { StartingPrice, ServicePrices } from "./PriceBlock";
import { VehicleImage } from "./VehicleImage";

export function VehicleCard({ v, onOpen }: { v: Vehicle; onOpen: (slug: string) => void }) {
  return (
    <article className="card">
      <button type="button" className="card-media" onClick={() => onOpen(v.slug)} aria-label={`Lihat detail ${v.name}`}>
        <VehicleImage v={v} />
        <span className="chip">{v.category}</span>
      </button>
      <div className="card-body">
        <h3>{v.name}</h3>
        <p className="specs">
          {v.seats} kursi · {v.transmission} · {v.fuel}
        </p>
        <StartingPrice v={v} />
        <ServicePrices v={v} />
        <button type="button" className="btn btn-outline" onClick={() => onOpen(v.slug)}>
          Lihat detail &amp; pesan
        </button>
      </div>
    </article>
  );
}
