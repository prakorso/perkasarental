import { vehicles } from "../data/vehicles";
import { VehicleCard } from "./VehicleCard";

export function VehicleCatalog({ selectedId, onSelect }: { selectedId: string; onSelect: (id: string) => void }) {
  return (
    <section id="unit" className="section catalog" aria-labelledby="unit-title">
      <div className="container">
        <h2 id="unit-title">Pilihan Unit Kami</h2>
        <p className="section__sub">Temukan kendaraan yang sesuai dengan kebutuhan perjalanan Anda.</p>
        <ul className="grid-cards">
          {vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} selected={v.id === selectedId} onSelect={onSelect} />)}
        </ul>
      </div>
    </section>
  );
}
