import { describe, expect, it } from "vitest";
import { canCreateOrder, computeOrderTotals, normalizeShipping } from "./orders";

describe("order rules", () => {
  it("adds the platform fee to the buyer total only", () => {
    expect(computeOrderTotals(1_000_000, 0.05)).toEqual({
      amount: 1_000_000,
      platformFee: 50_000,
      buyerTotal: 1_050_000,
      sellerReceives: 1_000_000,
    });
    expect(computeOrderTotals(990_000, 0.05).platformFee).toBe(49_500);
  });

  it("blocks self-purchase, inactive listings, and duplicate open orders", () => {
    expect(() => canCreateOrder({ sellerId: "s1", status: "ACTIVE" }, "s1", null)).toThrow();
    expect(() => canCreateOrder({ sellerId: "s1", status: "SOLD" }, "b1", null)).toThrow();
    expect(() => canCreateOrder({ sellerId: "s1", status: "ACTIVE" }, "b1", { status: "HELD" })).toThrow();
    expect(() => canCreateOrder({ sellerId: "s1", status: "ACTIVE" }, "b1", { status: "AWAITING_PAYMENT" })).toThrow();
    expect(() => canCreateOrder({ sellerId: "s1", status: "ACTIVE" }, "b1", { status: "RELEASED" })).not.toThrow();
    expect(() => canCreateOrder({ sellerId: "s1", status: "ACTIVE" }, "b1", null)).not.toThrow();
  });

  it("requires a tracking code for shipped orders but not for pickup", () => {
    expect(normalizeShipping({ shippingMethod: "PICKUP" })).toEqual({ shippingMethod: "PICKUP", trackingCode: null });
    expect(normalizeShipping({ shippingMethod: "POST", trackingCode: " 123456789 " })).toEqual({ shippingMethod: "POST", trackingCode: "123456789" });
    expect(() => normalizeShipping({ shippingMethod: "TIPAX" })).toThrow();
  });
});
