import { describe, expect, it, vi } from "vitest";
vi.mock("./supabase", () => ({ supabase: null }));
import { assignLanes, toCalEvent } from "./calendarData";

const blk = (o: Record<string, unknown> = {}) => ({ id: "b", vehicle_id: "v", kind: "booking", start_at: "2027-01-12T03:00:00+00:00", end_at: "2027-01-14T03:00:00+00:00", note: null, expires_at: null,
  booking: { code: "BK-1", status: "confirmed", customer: { name: "Budi" } }, ...o });
const now = Date.parse("2027-01-10T00:00:00Z");

describe("toCalEvent", () => {
  it("memetakan booking terkonfirmasi ke tanggal & jam WIB", () => {
    const e = toCalEvent(blk() as never, now)!;
    expect(e).toMatchObject({ start: "2027-01-12", end: "2027-01-14", kind: "confirmed", time: "10:00 – 10:00", label: "Budi · BK-1" });
  });
  it("hold kedaluwarsa tidak ditampilkan", () => {
    expect(toCalEvent(blk({ kind: "hold", expires_at: "2027-01-09T00:00:00+00:00" }) as never, now)).toBeNull();
  });
  it("unit aktif yang lewat jadwal diperpanjang dan ditandai terlambat", () => {
    const e = toCalEvent(blk({ booking: { code: "BK-2", status: "active", customer: { name: "A" } } }) as never, Date.parse("2027-01-16T03:00:00Z"))!;
    expect(e.kind).toBe("overdue"); expect(e.end).toBe("2027-01-16");
  });
  it("blok perawatan memakai catatan", () => {
    expect(toCalEvent(blk({ kind: "maintenance", booking: null, note: "Servis 40.000 km" }) as never, now)!.label).toBe("Servis 40.000 km");
  });
});
describe("assignLanes", () => {
  it("acara yang beririsan hari (serah-terima sehari) dipisah ke lajur berbeda", () => {
    expect(assignLanes([{ start: "2027-01-12", end: "2027-01-14" }, { start: "2027-01-14", end: "2027-01-16" }, { start: "2027-01-17", end: "2027-01-18" }])).toEqual([0, 1, 0]);
  });
});
