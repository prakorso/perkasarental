import avanza from "../assets/car-avanza.webp";
import innova from "../assets/car-innova.webp";
import xpander from "../assets/car-xpander.webp";

export interface Vehicle {
  id: string;
  name: string;
  seats: number;
  transmission: "Manual" | "Automatic";
  /** Harga mulai dari per hari (IDR). CONTOH — bukan harga final. */
  pricePerDay: number;
  image: string;
}

/** DATA CONTOH untuk fase desain. Nama, spesifikasi, harga, dan foto adalah placeholder. */
export const vehicles: Vehicle[] = [
  { id: "avanza", name: "Toyota Avanza", seats: 7, transmission: "Manual", pricePerDay: 450000, image: avanza },
  { id: "innova", name: "Toyota Innova", seats: 7, transmission: "Automatic", pricePerDay: 750000, image: innova },
  { id: "xpander", name: "Mitsubishi Xpander", seats: 7, transmission: "Automatic", pricePerDay: 650000, image: xpander },
];
