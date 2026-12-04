export type EscrowStatus = "AWAITING_PAYMENT" | "HELD" | "RELEASED" | "REFUNDED" | "CANCELLED";

export type EscrowEvent = "PAY" | "CONFIRM_DELIVERY" | "REFUND" | "CANCEL";

export interface EscrowOrder {
  itemPrice: number;
  platformFeeRate: number;
  status: EscrowStatus;
}

export const DEFAULT_PLATFORM_FEE_RATE = 0.05;
export const AUTO_RELEASE_MS = 72 * 60 * 60 * 1000;

/** Fee rates are operational settings, so clamp them instead of trusting env input. */
export function parsePlatformFeeRate(raw: string | undefined) {
  const value = Number(raw);
  if (!Number.isFinite(value) || value < 0) return DEFAULT_PLATFORM_FEE_RATE;
  return Math.min(value, 0.2);
}

export function calculateEscrowBreakdown(order: EscrowOrder) {
  const platformFee = Math.round(order.itemPrice * order.platformFeeRate);

  return {
    itemPrice: order.itemPrice,
    platformFee,
    buyerTotal: order.itemPrice + platformFee,
    sellerReceives: order.itemPrice,
    status: order.status,
  };
}

export function nextEscrowStatus(status: EscrowStatus, event: EscrowEvent): EscrowStatus {
  if (status === "AWAITING_PAYMENT" && event === "PAY") return "HELD";
  if (status === "AWAITING_PAYMENT" && event === "CANCEL") return "CANCELLED";
  if (status === "HELD" && event === "CONFIRM_DELIVERY") return "RELEASED";
  if (status === "HELD" && event === "REFUND") return "REFUNDED";

  return status;
}

export function autoReleaseDeadline(paidAt: Date, windowMs = AUTO_RELEASE_MS) {
  return new Date(paidAt.getTime() + windowMs);
}

/** Released lazily on read: there is no background worker in this deployment. */
export function isAutoReleaseDue(order: { status: string; autoReleaseAt: Date | null }, now = new Date()) {
  return order.status === "HELD" && order.autoReleaseAt !== null && order.autoReleaseAt <= now;
}
