import type { Vehicle } from "../types";
import { CarArt } from "./CarArt";

export function VehicleImage({ v, eager = false }: { v: Vehicle; eager?: boolean }) {
  if (v.images[0]) {
    return <img src={v.images[0]} alt={v.name} width={640} height={360} loading={eager ? "eager" : "lazy"} className="car-photo" />;
  }
  return <CarArt color={v.color} label={v.name} />;
}
