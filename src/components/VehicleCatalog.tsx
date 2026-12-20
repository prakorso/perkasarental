import { vehicles } from "../data/vehicles";
import { VehicleCard } from "./VehicleCard";

export function VehicleCatalog({ onSelect }: { onSelect: (id: string) => void }) {
  return (
    <section id="unit" className="section catalog" aria-labelledby="unit-title">
      <div className="container">
        <h2 id="unit-title">Unit untuk Setiap Rencana</h2>
        <p className="section__sub">Pilih unit, lalu cek ketersediaan untuk tanggalmu.</p>
        <ul className="grid-cards">
          {vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} onSelect={onSelect} />)}
        </ul>
      </div>
    </section>
  );
}
