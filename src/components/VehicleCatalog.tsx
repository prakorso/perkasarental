import { catalog } from "../lib/catalog";
import { VehicleCard } from "./VehicleCard";

export function VehicleCatalog({ onSelect }: { onSelect: (id: string) => void }) {
  return (
    <section id="unit" className="section catalog" aria-labelledby="unit-title">
      <div className="container">
        <h2 id="unit-title">Unit untuk Setiap Rencana</h2>
        <p className="section__sub">Pilih unit, lalu cek ketersediaan untuk tanggalmu.</p>
        {catalog.vehicles.length > 0 ? (
          <ul className="grid-cards">
            {catalog.vehicles.map((v) => <VehicleCard key={v.id} vehicle={v} onSelect={onSelect} />)}
          </ul>
        ) : (
          <p className="catalog__empty" role="status">
            {catalog.failed ? "Daftar unit belum bisa dimuat. Muat ulang halaman, atau hubungi kami lewat WhatsApp." : "Unit akan segera tersedia. Hubungi kami lewat WhatsApp untuk info terbaru."}
          </p>
        )}
      </div>
    </section>
  );
}
