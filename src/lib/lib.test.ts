import { describe, expect, it } from "vitest";
import { formatRupiah, normalizePhone } from "./format";
import { toISODate, validateInquiry, type InquiryValues } from "./validation";

const ids = ["avanza", "innova"];
const ok: InquiryValues = {
  name: "Budi", phone: "081234567890", vehicleId: "avanza",
  startDate: "2030-01-10", startTime: "09:00", endDate: "2030-01-12", service: "self-drive", notes: "",
};

describe("format", () => {
  it("formats rupiah with space", () => expect(formatRupiah(450000)).toBe("Rp 450.000"));
  it("normalizes phones", () => {
    expect(normalizePhone("0812-3456-7890")).toBe("6281234567890");
    expect(normalizePhone("+6281234567890")).toBe("6281234567890");
    expect(normalizePhone("12345")).toBeNull();
  });
});

describe("validateInquiry", () => {
  it("accepts valid input", () => expect(validateInquiry(ok, "2030-01-01", ids)).toEqual({}));
  it("requires required fields", () => {
    const e = validateInquiry({ ...ok, name: "", phone: "", vehicleId: "", startDate: "", endDate: "" }, "2030-01-01", ids);
    expect(Object.keys(e).sort()).toEqual(["endDate", "name", "phone", "startDate", "vehicleId"]);
  });
  it("rejects end before start", () =>
    expect(validateInquiry({ ...ok, endDate: "2030-01-09" }, "2030-01-01", ids).endDate).toBeTruthy());
  it("tanggal selesai harus setelah tanggal mulai (min 1 hari)", () => {
    expect(validateInquiry({ ...ok, endDate: "2030-01-10" }, "2030-01-01", ids).endDate).toBeTruthy();
    expect(validateInquiry({ ...ok, endDate: "2030-01-11" }, "2030-01-01", ids).endDate).toBeUndefined();
  });
  it("jam mulai wajib setelah tanggal mulai dipilih", () => {
    expect(validateInquiry({ ...ok, startTime: "" }, "2030-01-01", ids).startTime).toBeTruthy();
    expect(validateInquiry({ ...ok, startDate: "", startTime: "" }, "2030-01-01", ids).startTime).toBeUndefined();
  });
  it("rejects past start", () =>
    expect(validateInquiry(ok, "2030-02-01", ids).startDate).toBeTruthy());
  it("rejects unknown vehicle", () =>
    expect(validateInquiry({ ...ok, vehicleId: "x" }, "2030-01-01", ids).vehicleId).toBeTruthy());
  it("toISODate uses local date", () => expect(toISODate(new Date(2030, 0, 5))).toBe("2030-01-05"));
});

import { estimate, rentalDays } from "./pricing";
describe("pricing", () => {
  const v = { id: "x", name: "X", seats: 7, transmission: "Manual" as const, pricePerDay: 450000, driverPerDay: 300000, image: "" };
  it("menghitung blok 24 jam (selisih tanggal)", () => {
    expect(rentalDays("2027-01-10", "2027-01-10")).toBe(0);
    expect(rentalDays("2027-01-10", "2027-01-11")).toBe(1);
    expect(rentalDays("2027-01-10", "2027-01-12")).toBe(2);
    expect(rentalDays("", "2027-01-12")).toBe(0);
    expect(rentalDays("2027-01-12", "2027-01-10")).toBe(0);
  });
  it("estimasi berbeda untuk dengan/tanpa sopir", () => {
    expect(estimate(v, "self-drive", "2027-01-10", "2027-01-12").total).toBe(900000);
    expect(estimate(v, "with-driver", "2027-01-10", "2027-01-12").total).toBe(1500000);
    expect(estimate(undefined, "self-drive", "2027-01-10", "2027-01-12").total).toBe(0);
  });
});

import { docFileError, docPath, isValidDocPath } from "./docStorage";
describe("docStorage", () => {
  const tok = "0123456789abcdef0123456789abcdef";
  it("path sesuai aturan database", () => {
    const p = docPath(tok, "ktp", "image/png")!;
    expect(isValidDocPath(p)).toBe(true);
    expect(p.startsWith(tok + "/ktp-")).toBe(true);
    expect(docPath("BK-123", "ktp", "image/png")).toBeNull();
    expect(docPath(tok, "ktp", "image/gif")).toBeNull();
    expect(isValidDocPath(tok + "/../x.jpg")).toBe(false);
    expect(isValidDocPath("0".repeat(32) + "/sim-a1b2c3d4.pdf")).toBe(true);
  });
  it("validasi file", () => {
    expect(docFileError({ type: "image/jpeg", size: 1000 })).toBeNull();
    expect(docFileError({ type: "text/html", size: 1000 })).toMatch(/Format/);
    expect(docFileError({ type: "image/png", size: 6 * 1024 * 1024 })).toMatch(/5 MB/);
    expect(docFileError({ type: "image/png", size: 0 })).toMatch(/kosong/);
  });
});

import { mapFormError } from "./rentalFormApi";
describe("rentalFormApi", () => {
  it("memetakan galat database ke pesan ramah", () => {
    expect(mapFormError("form_closed").code).toBe("closed");
    expect(mapFormError("invalid_token").code).toBe("closed");
    expect(mapFormError("rate_limited").code).toBe("rate_limited");
    expect(mapFormError("invalid_phone").code).toBe("invalid");
    expect(mapFormError("doc_missing").code).toBe("invalid");
    expect(mapFormError("???").code).toBe("network");
  });
});

describe("overlapsRanges (jam + jeda 2 jam)", async () => {
  const { overlapsRanges } = await import("./api");
  const r = [{ start: "2027-01-12", end: "2027-01-14", startAt: "2027-01-12T10:00", endAt: "2027-01-14T12:00" }];
  it("mulai tepat setelah jeda lolos, sebelum jeda bentrok", () => {
    expect(overlapsRanges(r, "2027-01-14", "2027-01-15", "12:00")).toBe(false);
    expect(overlapsRanges(r, "2027-01-14", "2027-01-15", "11:59")).toBe(true);
  });
  it("sewa yang selesai tepat saat blok mulai lolos", () => {
    expect(overlapsRanges(r, "2027-01-11", "2027-01-12", "10:00")).toBe(false);
    expect(overlapsRanges(r, "2027-01-11", "2027-01-12", "10:01")).toBe(true);
  });
  it("tanpa jam: perkiraan per hari; tanpa startAt: tanggal inklusif lama", () => {
    expect(overlapsRanges(r, "2027-01-14", "2027-01-15")).toBe(true);
    expect(overlapsRanges([{ start: "2027-01-12", end: "2027-01-14" }], "2027-01-14", "2027-01-15", "18:00")).toBe(true);
  });
});
