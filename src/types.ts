export type ServiceCode = "self_drive" | "with_driver";

export interface ServiceOffer {
  enabled: boolean;
  /** Harga per hari dalam Rupiah (integer). */
  pricePerDay: number;
}

export interface Vehicle {
  slug: string;
  name: string;
  category: string;
  year: number;
  seats: number;
  transmission: "Manual" | "Otomatis";
  fuel: string;
  features: string[];
  description: string;
  /** URL gambar (nanti dari storage). Kosong = tampilkan ilustrasi. */
  images: string[];
  /** Warna aksen untuk ilustrasi placeholder. */
  color: string;
  services: Record<ServiceCode, ServiceOffer>;
}

export const SERVICE_LABEL: Record<ServiceCode, string> = {
  self_drive: "Lepas kunci",
  with_driver: "Dengan driver",
};
