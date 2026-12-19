import { useState } from "react";
import { Header } from "./components/Header";
import { HeroSection } from "./components/HeroSection";
import { VehicleCatalog } from "./components/VehicleCatalog";
import { ServiceAdvantages } from "./components/ServiceAdvantages";
import { RentalInquiryForm } from "./components/RentalInquiryForm";
import { RentalSteps } from "./components/RentalSteps";
import { Footer } from "./components/Footer";
import { scrollToId, useScrollSpy } from "./lib/scroll";

const SPY_IDS = ["beranda", "unit", "sewa", "cara-sewa", "tentang-kami"];

export default function App() {
  const [vehicleId, setVehicleId] = useState("");
  const active = useScrollSpy(SPY_IDS);
  return (
    <>
      <a className="skip" href="#konten">Lewati ke konten</a>
      <Header activeId={active} />
      <main id="konten" tabIndex={-1}>
        <HeroSection />
        <VehicleCatalog onSelect={(id) => { setVehicleId(id); scrollToId("sewa"); }} />
        <ServiceAdvantages />
        <RentalInquiryForm vehicleId={vehicleId} onVehicleChange={setVehicleId} />
        <RentalSteps />
      </main>
      <Footer />
    </>
  );
}
