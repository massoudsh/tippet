import { z } from "zod";
import { calculateEscrowBreakdown, parsePlatformFeeRate, type EscrowStatus } from "./escrow";

export const shippingMethods = ["PICKUP", "POST", "TIPAX"] as const;

export const orderCreateSchema = z.object({
  itemId: z.string().uuid("کالای انتخابی معتبر نیست."),
  offerId: z.string().uuid().optional(),
  shippingMethod: z.enum(shippingMethods).default("PICKUP"),
  shippingNote: z.string().trim().max(200).optional(),
});

export const shippingSchema = z.object({
  shippingMethod: z.enum(shippingMethods),
  trackingCode: z.string().trim().min(4, "کد رهگیری حداقل ۴ نویسه است.").max(40).optional(),
});

export type OrderCreateInput = z.infer<typeof orderCreateSchema>;
export type ShippingInput = z.infer<typeof shippingSchema>;

export function computeOrderTotals(amount: number, feeRate = parsePlatformFeeRate(process.env.PLATFORM_FEE_RATE)) {
  const breakdown = calculateEscrowBreakdown({ itemPrice: amount, platformFeeRate: feeRate, status: "AWAITING_PAYMENT" });
  return { amount, platformFee: breakdown.platformFee, buyerTotal: breakdown.buyerTotal, sellerReceives: breakdown.sellerReceives };
}

/** Only one open order may exist per listing, and nobody buys their own item. */
export function canCreateOrder(
  item: { sellerId: string; status: string },
  buyerId: string,
  openOrder: { status: EscrowStatus } | null,
) {
  if (item.sellerId === buyerId) throw new Error("خرید کالای خودت ممکن نیست.");
  if (item.status !== "ACTIVE") throw new Error("این کالا دیگر برای خرید فعال نیست.");
  if (openOrder && (openOrder.status === "AWAITING_PAYMENT" || openOrder.status === "HELD")) {
    throw new Error("برای این کالا یک سفارش باز وجود دارد.");
  }
}

/** Tracking is mandatory for shipped orders, but pickup needs none. */
export function normalizeShipping(input: ShippingInput) {
  if (input.shippingMethod === "PICKUP") return { shippingMethod: input.shippingMethod, trackingCode: null };
  const trackingCode = input.trackingCode?.trim();
  if (!trackingCode) throw new Error("برای ارسال پستی، کد رهگیری لازم است.");
  return { shippingMethod: input.shippingMethod, trackingCode };
}
