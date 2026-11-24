import { describe, expect, it } from "vitest";
import { assertOfferable, calculateBundleTotal, effectiveOfferStatus, validateOfferAmount } from "./offers";
import { normalizeSavedSearch } from "./social";

describe("offers", () => {
  it("accepts offers between half and just below list price", () => {
    expect(validateOfferAmount(1_000_000, 500_000)).toBe(500_000);
    expect(validateOfferAmount(1_000_000, 999_999)).toBe(999_999);
  });

  it("rejects lowballs, zero, and offers at or above list price", () => {
    expect(() => validateOfferAmount(1_000_000, 499_999)).toThrow();
    expect(() => validateOfferAmount(1_000_000, 0)).toThrow();
    expect(() => validateOfferAmount(1_000_000, 1_000_000)).toThrow();
    expect(() => validateOfferAmount(1_000_000, 1_200_000)).toThrow();
  });

  it("blocks self-offers and non-active items", () => {
    expect(() => assertOfferable({ sellerId: "a", status: "ACTIVE", price: 1000 }, "a", 600)).toThrow();
    expect(() => assertOfferable({ sellerId: "b", status: "SOLD", price: 1000 }, "a", 600)).toThrow();
    expect(assertOfferable({ sellerId: "b", status: "ACTIVE", price: 1000 }, "a", 600)).toBe(600);
  });

  it("expires pending offers after their deadline only", () => {
    const now = new Date("2026-11-24T10:00:00Z");
    const past = new Date("2026-11-23T10:00:00Z");
    const future = new Date("2026-11-25T10:00:00Z");
    expect(effectiveOfferStatus({ expiresAt: past, status: "PENDING" }, now)).toBe("EXPIRED");
    expect(effectiveOfferStatus({ expiresAt: future, status: "PENDING" }, now)).toBe("PENDING");
    expect(effectiveOfferStatus({ expiresAt: past, status: "ACCEPTED" }, now)).toBe("ACCEPTED");
  });
});

describe("bundles", () => {
  const items = [
    { price: 100_000, status: "ACTIVE", sellerId: "s1" },
    { price: 250_000, status: "ACTIVE", sellerId: "s1" },
  ];

  it("sums items and applies the discount", () => {
    expect(calculateBundleTotal(items, 10)).toEqual({ subtotal: 350_000, discountAmount: 35_000, total: 315_000, count: 2 });
  });

  it("clamps the discount between 0 and 50 percent", () => {
    expect(calculateBundleTotal(items, 90).discountAmount).toBe(175_000);
    expect(calculateBundleTotal(items, -5).discountAmount).toBe(0);
  });

  it("rejects mixed sellers, sold items, and empty bundles", () => {
    expect(() => calculateBundleTotal([...items, { price: 1, status: "ACTIVE", sellerId: "s2" }])).toThrow();
    expect(() => calculateBundleTotal([items[0], { ...items[1], status: "SOLD" }])).toThrow();
    expect(() => calculateBundleTotal([])).toThrow();
  });
});

describe("saved searches", () => {
  it("requires at least one filter", () => {
    expect(() => normalizeSavedSearch({ label: "خالی" })).toThrow();
  });

  it("trims values and treats blanks as null", () => {
    expect(normalizeSavedSearch({ label: " کت ", q: " ", category: " کت ", maxPrice: 2_000_000 })).toEqual({
      label: "کت",
      query: null,
      city: null,
      category: "کت",
      size: null,
      maxPrice: 2_000_000,
    });
  });
});
