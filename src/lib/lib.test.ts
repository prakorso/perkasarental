import { describe, expect, it } from "vitest";
import { vehicles } from "../data/vehicles.sample";
import { formatRupiah, normalizePhone } from "./format";
import { enabledServices, estimate, rentalDays, startingPrice } from "./pricing";
import { buildMessage, buildWhatsAppUrl, configuredNumber, makeLeadCode } from "./whatsapp";

const byName = (n: string) => vehicles.find((v) => v.name.includes(n))!;

describe("pricing", () => {
  it("startingPrice is the cheapest enabled service", () => {
    expect(startingPrice(byName("Stargazer"))).toBe(350000);
  });
  it("driver-only vehicles start from the driver price and hide self-drive", () => {
    const alphard = byName("Alphard");
    expect(enabledServices(alphard)).toEqual(["with_driver"]);
    expect(startingPrice(alphard)).toBe(2200000);
  });
  it("returns null when no service is enabled", () => {
    const v = structuredClone(byName("Brio"));
    v.services.self_drive.enabled = false;
    expect(startingPrice(v)).toBeNull();
  });
  it("counts days with a minimum of one and rejects reversed ranges", () => {
    expect(rentalDays("2026-12-20", "2026-12-20")).toBe(1);
    expect(rentalDays("2026-12-20", "2026-12-23")).toBe(3);
    expect(rentalDays("2026-12-23", "2026-12-20")).toBeNull();
    expect(rentalDays("", "2026-12-20")).toBeNull();
  });
  it("estimates only for enabled services", () => {
    expect(estimate(byName("Stargazer"), "with_driver", "2026-12-20", "2026-12-22")).toEqual({ days: 2, perDay: 750000, total: 1500000 });
    expect(estimate(byName("Brio"), "with_driver", "2026-12-20", "2026-12-22")).toBeNull();
  });
});

describe("format", () => {
  it("formats rupiah", () => expect(formatRupiah(1500000)).toBe("Rp1.500.000"));
  it("normalizes Indonesian phones", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+62 812 3456 7890")).toBe("6281234567890");
    expect(normalizePhone("81234567890")).toBe("6281234567890");
    expect(normalizePhone("12345")).toBeNull();
    expect(normalizePhone("0211234567")).toBeNull();
  });
});

describe("whatsapp", () => {
  it("builds a message with code, service and estimate, and an encoded URL", () => {
    const code = makeLeadCode(() => 0);
    expect(code).toBe("GP-AAAAAA");
    const msg = buildMessage(
      {
        name: " Budi ",
        phone: "6281234567890",
        vehicleName: "Hyundai Stargazer",
        service: "with_driver",
        pickupDate: "2026-12-20",
        returnDate: "2026-12-22",
        location: "Bandara",
        notes: "",
        estimate: { days: 2, perDay: 750000, total: 1500000 },
      },
      code,
    );
    expect(msg).toContain("Kode: GP-AAAAAA");
    expect(msg).toContain("Nama: Budi");
    expect(msg).toContain("Layanan: Dengan driver");
    expect(msg).toContain("Estimasi: Rp1.500.000 (2 hari x Rp750.000)");
    expect(msg).not.toContain("Catatan:");
    const url = buildWhatsAppUrl("6281234567890", msg);
    expect(url.startsWith("https://wa.me/6281234567890?text=")).toBe(true);
    expect(decodeURIComponent(url.split("text=")[1])).toBe(msg);
  });
  it("validates the configured number", () => {
    expect(configuredNumber("6281234567890")).toBe("6281234567890");
    expect(configuredNumber("")).toBeNull();
    expect(configuredNumber(undefined)).toBeNull();
    expect(configuredNumber("123")).toBeNull();
  });
});
