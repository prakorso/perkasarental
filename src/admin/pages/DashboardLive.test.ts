import { describe, expect, it, vi } from "vitest";
vi.mock("../supabase", () => ({ supabase: null }));
import { revenueOf } from "./DashboardLive";
import type { Rental } from "../rentalStore";

describe("revenueOf", () => {
  it("tarif × hari + ongkos antar + denda (dengan sopir menambah tarif sopir)", () => {
    const r = { startAt: "2027-01-12T10:00", endAt: "2027-01-14T10:00", dailyRate: 450000, driverRate: 300000, service: "with_driver", deliveryFee: 50000, lateFeeAmount: 45000 } as Rental;
    expect(revenueOf(r)).toBe(2 * 750000 + 50000 + 45000);
  });
  it("tanpa ongkos/denda", () => {
    expect(revenueOf({ startAt: "2027-01-12T10:00", endAt: "2027-01-13T10:00", dailyRate: 400000, driverRate: 0, service: "self_drive", deliveryFee: null } as Rental)).toBe(400000);
  });
});
