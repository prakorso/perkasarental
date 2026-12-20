import { describe, expect, it } from "vitest";
import { addMinutes, billedDays, canTransition, deliveryQuote, lateFee, needsCollateral, nextCode, overlaps, tabOf, type RentalLike } from "./rental";

describe("billedDays (24 jam sejak jam mulai)", () => {
  it("48 jam = 2", () => expect(billedDays("2030-01-10T09:00", "2030-01-12T09:00")).toBe(2));
  it("25 jam = 2", () => expect(billedDays("2030-01-10T09:00", "2030-01-11T10:00")).toBe(2));
  it("1 jam = 1", () => expect(billedDays("2030-01-10T09:00", "2030-01-10T10:00")).toBe(1));
  it("selesai ≤ mulai = 0", () => expect(billedDays("2030-01-10T09:00", "2030-01-10T09:00")).toBe(0));
  it("jaminan hanya >3 hari", () => {
    expect(needsCollateral("2030-01-10T09:00", "2030-01-13T09:00")).toBe(false);
    expect(needsCollateral("2030-01-10T09:00", "2030-01-13T09:30")).toBe(true);
  });
});
describe("ongkos antar", () => {
  it("batas persis", () => {
    expect(deliveryQuote(5)).toEqual({ ok: true, fee: 0 });
    expect(deliveryQuote(5.1)).toEqual({ ok: true, fee: 50000 });
    expect(deliveryQuote(10)).toEqual({ ok: true, fee: 50000 });
    expect(deliveryQuote(10.1)).toEqual({ ok: true, fee: 100000 });
    expect(deliveryQuote(20)).toEqual({ ok: true, fee: 100000 });
  });
  it(">20 km ditolak, input salah ditolak", () => {
    expect(deliveryQuote(20.1)).toEqual({ ok: false, reason: "too_far" });
    expect(deliveryQuote(null)).toEqual({ ok: false, reason: "invalid" });
    expect(deliveryQuote(-1)).toEqual({ ok: false, reason: "invalid" });
  });
});
describe("denda", () => {
  const end = "2030-01-10T09:00";
  it("dalam toleransi = 0", () => expect(lateFee(end, addMinutes(end, 30), 500000)).toBe(0));
  it("45 menit = 1 jam", () => expect(lateFee(end, addMinutes(end, 45), 500000)).toBe(50000));
  it("3j10m = 4 jam", () => expect(lateFee(end, addMinutes(end, 190), 500000)).toBe(200000));
  it("6 jam = 1 hari", () => expect(lateFee(end, addMinutes(end, 360), 500000)).toBe(500000));
  it("26 jam = 1 hari + 2 jam", () => expect(lateFee(end, addMinutes(end, 1560), 500000)).toBe(600000));
  it("lebih awal = 0", () => expect(lateFee(end, addMinutes(end, -60), 500000)).toBe(0));
});
describe("tab daftar", () => {
  it("inquiry / booking / selesai", () => {
    expect(["new_inquiry", "under_review", "quoted", "waiting_payment"].map((s) => tabOf(s as never))).toEqual(["inquiry", "inquiry", "inquiry", "inquiry"]);
    expect(["confirmed", "docs_review", "ready_for_handover", "active", "overdue", "returned"].every((s) => tabOf(s as never) === "booking")).toBe(true);
    expect(tabOf("completed")).toBe("selesai"); expect(tabOf("cancelled")).toBe("selesai");
  });
});
describe("kode & jadwal", () => {
  it("kode berikutnya", () => {
    expect(nextCode("CUS", [])).toBe("CUS-0001");
    expect(nextCode("CUS", ["CUS-0001", "CUS-0007", "X-9"])).toBe("CUS-0008");
  });
  it("jeda 2 jam antar-sewa", () => {
    const a = { startAt: "2030-01-10T09:00", endAt: "2030-01-11T09:00" };
    expect(overlaps(a, { startAt: "2030-01-11T10:30", endAt: "2030-01-12T09:00" })).toBe(true);
    expect(overlaps(a, { startAt: "2030-01-11T11:00", endAt: "2030-01-12T09:00" })).toBe(false);
  });
});
describe("guard transisi", () => {
  const base: RentalLike = { id: "a", vehicleId: "v1", startAt: "2030-01-10T09:00", endAt: "2030-01-11T09:00", status: "quoted", address: "", deliveryLocked: false, docsApproved: false, collateralRecorded: false };
  it("tolak lompat status", () => expect(canTransition(base, "active", [base]).ok).toBe(false));
  it("hold butuh unit", () => expect(canTransition({ ...base, vehicleId: "" }, "waiting_payment", []).ok).toBe(false));
  it("hold ditolak bila bentrok", () => {
    const other = { ...base, id: "b", status: "confirmed" as const };
    expect(canTransition(base, "waiting_payment", [base, other]).ok).toBe(false);
  });
  it("serah-terima butuh dokumen, ongkos terkunci, jaminan", () => {
    const r = { ...base, status: "docs_review" as const, address: "Jl. A" };
    expect(canTransition(r, "ready_for_handover", [r]).ok).toBe(false);
    const r2 = { ...r, docsApproved: true };
    expect(canTransition(r2, "ready_for_handover", [r2]).ok).toBe(false);
    const r3 = { ...r2, deliveryLocked: true, handoverVerified: true };
    expect(canTransition(r3, "ready_for_handover", [r3]).ok).toBe(true);
    const long = { ...r3, endAt: "2030-01-15T09:00" };
    expect(canTransition(long, "ready_for_handover", [long]).ok).toBe(false);
  });
  it("mulai sewa butuh verifikasi serah-terima", () => {
    const r = { ...base, status: "ready_for_handover" as const, docsApproved: true, handoverVerified: false, agreementSigned: true };
    expect(canTransition(r, "active", [r]).ok).toBe(false);
    expect(canTransition({ ...r, handoverVerified: true }, "active", [r]).ok).toBe(true);
    expect(canTransition({ ...r, handoverVerified: true, agreementSigned: false }, "active", [r]).ok).toBe(false);
  });
  it("returned butuh waktu kembali", () => {
    const r = { ...base, status: "active" as const };
    expect(canTransition(r, "returned", [r]).ok).toBe(false);
    expect(canTransition(r, "returned", [r], "2030-01-11T10:00").ok).toBe(true);
  });
});

import { agreementText, agreementSections, AGREEMENT_VERSION } from "./agreement";
describe("surat pernyataan", () => {
  const i = { code: "RN-0001", customerName: "Agus Salim", customerCode: "CUS-0001", whatsapp: "6281255550001", unitName: "Toyota Innova", service: "self_drive" as const, startAt: "2030-01-10T09:00", endAt: "2030-01-12T09:00", dailyRate: 750000, driverRate: 350000, address: "Jl. Mawar 1", distanceKm: 7, deliveryFee: 50000 };
  it("memuat data penyewa, angka sewa, dan aturan denda", () => {
    const t = agreementText(i);
    expect(t).toContain("Agus Salim"); expect(t).toContain("RN-0001"); expect(t).toContain("2 hari");
    expect(t).toContain("30 menit"); expect(t).toContain("10%"); expect(t).toContain("6 jam");
    expect(t).toContain("Rp 1.500.000"); expect(t).toContain("Rp 50.000");
  });
  it("jaminan hanya wajib untuk sewa > 3 hari", () => {
    expect(agreementText(i)).toContain("tidak diwajibkan");
    expect(agreementText({ ...i, endAt: "2030-01-15T09:00" })).toContain("WAJIB diserahkan");
  });
  it("versi tercatat", () => { expect(AGREEMENT_VERSION).toBeTruthy(); expect(agreementSections(i).length).toBeGreaterThan(5); });
});

describe("jaminan dikembalikan sebelum selesai", () => {
  it("menolak completed bila jaminan belum kembali", () => {
    const r = { status: "returned" as const, vehicleId: "v", startAt: "2027-01-01T09:00", endAt: "2027-01-06T09:00", deliveryLocked: true, docsApproved: true, collateralRecorded: true, collateralPending: true };
    expect(canTransition(r as never, "completed", []).ok).toBe(false);
    expect(canTransition({ ...r, collateralPending: false } as never, "completed", []).ok).toBe(true);
  });
});

import { dueNotifications, notifText } from "./notify";
describe("antrian notifikasi WA", () => {
  const base = { id: "1", code: "RN-0001", status: "active", startedAt: "2027-01-01T09:00", endAt: "2027-01-03T09:00" };
  const ctx = () => ({ name: "Agus", unit: "Avanza" });
  const kinds = (now: string, over = {}) => dueNotifications([{ ...base, ...over }], ctx, now).map((d) => d.kind);
  it("jadwal t-3 jam dan t-1 jam", () => {
    expect(kinds("2027-01-01T09:00")).toEqual(["start"]);
    expect(kinds("2027-01-03T05:59")).toEqual(["start"]);
    expect(kinds("2027-01-03T06:00")).toEqual(["start", "t3h"]);
    expect(kinds("2027-01-03T08:00")).toEqual(["start", "t3h", "t1h"]);
  });
  it("pesan terlambat hanya setelah admin konfirmasi belum kembali", () => {
    expect(kinds("2027-01-03T10:00")).toEqual(["start"]);
    expect(kinds("2027-01-03T10:00", { lateConfirmed: true })).toEqual(["start", "late"]);
    expect(kinds("2027-01-03T09:10", { lateConfirmed: true })).toEqual(["start"]);
  });
  it("tidak mengulang yang sudah dikirim/dilewati", () => {
    expect(kinds("2027-01-03T08:00", { notif: { start: { at: "x", state: "sent" }, t3h: { at: "x", state: "skipped" } } })).toEqual(["t1h"]);
  });
  it("terima kasih setelah kembali; teks memuat nama dan unit", () => {
    expect(kinds("2027-01-03T10:00", { status: "returned", returnedAt: "2027-01-03T09:05" })).toEqual(["thanks"]);
    expect(notifText("t1h", base, { name: "Agus", unit: "Avanza" })).toContain("Agus");
  });
});

import { returnAlert, returnTimeError } from "./rental";
describe("pengembalian: peringatan & validasi waktu", () => {
  const r = { status: "active", endAt: "2027-01-03T09:00" };
  it("peringatan admin lalu eskalasi Owner", () => {
    expect(returnAlert(r, "2027-01-03T09:29")).toBe("none");
    expect(returnAlert(r, "2027-01-03T09:30")).toBe("admin");
    expect(returnAlert(r, "2027-01-03T10:29")).toBe("admin");
    expect(returnAlert(r, "2027-01-03T10:30")).toBe("owner");
  });
  it("tidak ada peringatan bila admin sudah konfirmasi belum kembali / sudah kembali", () => {
    expect(returnAlert({ ...r, lateConfirmed: true }, "2027-01-04T09:00")).toBe("none");
    expect(returnAlert({ ...r, status: "returned" }, "2027-01-04T09:00")).toBe("none");
  });
  it("waktu kembali: tidak sebelum mulai, tidak di masa depan", () => {
    expect(returnTimeError("2027-01-01T09:00", "2027-01-01T08:00", "2027-01-03T12:00")).toMatch(/sebelum/);
    expect(returnTimeError("2027-01-01T09:00", "2027-01-03T13:00", "2027-01-03T12:00")).toMatch(/masa depan/);
    expect(returnTimeError("2027-01-01T09:00", "2027-01-03T11:00", "2027-01-03T12:00")).toBeNull();
  });
});
