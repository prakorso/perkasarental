import { describe, expect, it, vi } from "vitest";
vi.mock("./supabase", () => ({ supabase: null }));
import { addMonths, billedOf, paidOf, signed, sumByMonth, type Payment } from "./financeData";

const pay = (o: Partial<Payment>): Payment => ({ id: "p", code: "TX", booking_id: "b1", type: "sewa", method: "tunai", amount: 100, paid_on: "2027-01-10", note: null, ...o });
describe("financeData", () => {
  it("refund mengurangi pemasukan", () => {
    expect(signed(pay({ type: "refund", amount: 40 }))).toBe(-40);
    expect(paidOf([pay({ amount: 100 }), pay({ type: "refund", amount: 30 }), pay({ booking_id: "b2", amount: 999 })], "b1")).toBe(70);
  });
  it("tagihan = tarif×hari(+sopir) + antar + denda", () => {
    expect(billedOf({ startAt: "2027-01-12T10:00", endAt: "2027-01-14T10:00", dailyRate: 450000, driverRate: 300000, service: "with_driver", deliveryFee: 50000, lateFeeAmount: 45000 })).toBe(1500000 + 95000);
    expect(billedOf({ startAt: "2027-01-12T10:00", endAt: "2027-01-13T10:00", dailyRate: 400000, driverRate: 0, service: "self_drive", deliveryFee: null })).toBe(400000);
  });
  it("sumByMonth & addMonths", () => {
    expect(sumByMonth([{ d: "2027-01-05", v: 1 }, { d: "2027-01-20", v: 2 }, { d: "2027-02-01", v: 5 }], (r) => r.d, (r) => r.v)).toEqual({ "2027-01": 3, "2027-02": 5 });
    expect(addMonths("2027-01", -2)).toBe("2026-11"); expect(addMonths("2026-12", 1)).toBe("2027-01");
  });
});
