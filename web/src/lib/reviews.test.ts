import { describe, expect, it } from "vitest";
import { canAccessThread, maskPhone, normalizeMessageBody } from "./chat";
import { canReviewOrder, normalizeReviewBody, summarizeReviews } from "./reviews";

describe("reviews", () => {
  const released = { status: "RELEASED", buyerId: "buyer", releasedAt: new Date("2026-12-01") };

  it("only lets the buyer review a released order, once", () => {
    expect(() => canReviewOrder(released, "buyer", null)).not.toThrow();
    expect(() => canReviewOrder(released, "seller", null)).toThrow();
    expect(() => canReviewOrder({ ...released, status: "HELD" }, "buyer", null)).toThrow();
    expect(() => canReviewOrder({ ...released, releasedAt: null }, "buyer", null)).toThrow();
    expect(() => canReviewOrder(released, "buyer", { id: "r1" })).toThrow();
  });

  it("summarizes ratings with a distribution", () => {
    expect(summarizeReviews([])).toEqual({ count: 0, average: null, distribution: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
    expect(summarizeReviews([5, 5, 4])).toEqual({ count: 3, average: 4.7, distribution: { 1: 0, 2: 0, 3: 0, 4: 1, 5: 2 } });
    expect(summarizeReviews([9, 0]).average).toBe(3);
  });

  it("stores blank review text as null", () => {
    expect(normalizeReviewBody("   ")).toBeNull();
    expect(normalizeReviewBody(" عالی بود ")).toBe("عالی بود");
  });
});

describe("chat", () => {
  const thread = { buyerId: "b1", sellerId: "s1" };

  it("limits thread access to its two participants", () => {
    expect(canAccessThread(thread, "b1")).toBe(true);
    expect(canAccessThread(thread, "s1")).toBe(true);
    expect(canAccessThread(thread, "s2")).toBe(false);
  });

  it("validates message bodies", () => {
    expect(normalizeMessageBody("  سلام  ")).toBe("سلام");
    expect(() => normalizeMessageBody("   ")).toThrow();
    expect(() => normalizeMessageBody("x".repeat(1001))).toThrow();
  });

  it("masks contact numbers shown in a thread", () => {
    expect(maskPhone("09121234567")).toBe("0912***4567");
    expect(maskPhone("123")).toBe("***");
  });
});
