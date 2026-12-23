import { describe, expect, it, vi } from "vitest";
vi.mock("./supabase", () => ({ supabase: null }));
import { mapRow, friendly } from "./rentalRemote";

const row = {
  id: "b1", code: "BK-AAA111", customer_id: "c1", vehicle_id: "v1", service: "self_drive", status: "docs_review", requested_vehicle: "Avanza",
  start_at: "2026-12-24T02:00:00+00:00", end_at: "2026-12-26T02:00:00+00:00", start_date: "2026-12-24", end_date: "2026-12-26", start_time: "09:00:00",
  daily_rate: 450000, driver_rate: 300000, address: "Jl. A", map_link: null, distance_km: "7.5", delivery_fee: 50000, delivery_locked: true,
  docs_approved: false, collateral: null, agreement: { version: "draf-0.2", hash: "h", signedAt: "2026-12-24T09:00", ua: "ua", signaturePath: "admin/b1/signature-1.png" },
  source: { channel: "form_detail" }, created_at: "2026-12-20T01:00:00+00:00", customer_notes: "catatan", form_token: "t".repeat(32),
  docs: { ktp: "a", kk: "b", sim: "c" }, doc_review: { ktp: "ok", kk: "pending", sim: "pending" }, return_corrections: [], notif: {},
  customer: { id: "c1", code: "CUS-0001", name: "Budi", whatsapp: "6281234567890", created_at: "2026-12-20T01:00:00+00:00" }, vehicle: { name: "Toyota Avanza" },
  events: [{ event: "note", data: { text: "Halo" }, created_at: "2026-12-20T02:00:00+00:00" }, { event: "inquiry_submitted", data: {}, created_at: "2026-12-20T01:00:00+00:00" }],
};

describe("rentalRemote.mapRow", () => {
  it("memetakan waktu ke WIB lokal dan field turunan", () => {
    const { rental: r, customer } = mapRow(row);
    expect(r.startAt).toBe("2026-12-24T09:00"); expect(r.endAt).toBe("2026-12-26T09:00");
    expect(r.source).toBe("form"); expect(r.distanceKm).toBe(7.5); expect(r.vehicleName).toBe("Toyota Avanza"); expect(r.formToken).toHaveLength(32);
    expect(r.agreement?.signaturePath).toBe("admin/b1/signature-1.png"); expect(r.collateralRecorded).toBe(false);
    expect(customer.code).toBe("CUS-0001");
  });
  it("riwayat terurut naik dan berbahasa Indonesia", () => {
    const { rental: r } = mapRow(row);
    expect(r.events.map((e) => e.text)).toEqual(["Permintaan masuk dari form.", "Halo"]);
  });
});
describe("friendly", () => {
  it("menerjemahkan galat bentrok unit", () => expect(friendly("unit_not_available: BK-1 (a s/d b)")).toContain("tidak tersedia"));
});
