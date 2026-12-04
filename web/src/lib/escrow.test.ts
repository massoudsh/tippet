import { describe, expect, it } from "vitest";
import { autoReleaseDeadline, calculateEscrowBreakdown, isAutoReleaseDue, nextEscrowStatus, parsePlatformFeeRate } from "./escrow";

describe("escrow", () => {
  it("calculates buyer total and seller payout", () => {
    expect(calculateEscrowBreakdown({ itemPrice: 1_000_000, platformFeeRate: 0.05, status: "HELD" })).toEqual({
      itemPrice: 1_000_000,
      platformFee: 50_000,
      buyerTotal: 1_050_000,
      sellerReceives: 1_000_000,
      status: "HELD",
    });
  });

  it("moves funds through safe status transitions", () => {
    expect(nextEscrowStatus("AWAITING_PAYMENT", "PAY")).toBe("HELD");
    expect(nextEscrowStatus("HELD", "CONFIRM_DELIVERY")).toBe("RELEASED");
    expect(nextEscrowStatus("HELD", "REFUND")).toBe("REFUNDED");
    expect(nextEscrowStatus("AWAITING_PAYMENT", "CANCEL")).toBe("CANCELLED");
  });

  it("never reopens a settled order", () => {
    for (const status of ["RELEASED", "REFUNDED", "CANCELLED"] as const) {
      for (const event of ["PAY", "CONFIRM_DELIVERY", "REFUND", "CANCEL"] as const) {
        expect(nextEscrowStatus(status, event)).toBe(status);
      }
    }
    expect(nextEscrowStatus("HELD", "PAY")).toBe("HELD");
    expect(nextEscrowStatus("HELD", "CANCEL")).toBe("HELD");
  });

  it("clamps an invalid fee rate instead of trusting env input", () => {
    expect(parsePlatformFeeRate("0.08")).toBe(0.08);
    expect(parsePlatformFeeRate("9")).toBe(0.2);
    expect(parsePlatformFeeRate("-1")).toBe(0.05);
    expect(parsePlatformFeeRate("abc")).toBe(0.05);
    expect(parsePlatformFeeRate(undefined)).toBe(0.05);
  });

  it("auto-releases only held orders past their deadline", () => {
    const paidAt = new Date("2026-12-01T10:00:00Z");
    expect(autoReleaseDeadline(paidAt).toISOString()).toBe("2026-12-04T10:00:00.000Z");
    const due = autoReleaseDeadline(paidAt);
    expect(isAutoReleaseDue({ status: "HELD", autoReleaseAt: due }, new Date("2026-12-04T10:00:00Z"))).toBe(true);
    expect(isAutoReleaseDue({ status: "HELD", autoReleaseAt: due }, new Date("2026-12-04T09:59:00Z"))).toBe(false);
    expect(isAutoReleaseDue({ status: "RELEASED", autoReleaseAt: due }, new Date("2026-12-05T00:00:00Z"))).toBe(false);
    expect(isAutoReleaseDue({ status: "HELD", autoReleaseAt: null }, new Date())).toBe(false);
  });
});
