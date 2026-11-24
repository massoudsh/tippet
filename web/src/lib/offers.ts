import { z } from "zod";

export const MIN_OFFER_FRACTION = 0.5;
export const offerLifetimeMs = 48 * 60 * 60 * 1000;

export const offerCreateSchema = z.object({
  itemId: z.string().uuid(),
  amount: z.number().int().positive().max(1_000_000_000),
});

export const offerDecisionSchema = z.object({
  offerId: z.string().uuid(),
  action: z.enum(["ACCEPT", "DECLINE"]),
});

/** Offers must be at least half the asking price; below-market offers are rejected rather than silently clamped. */
export function validateOfferAmount(listPrice: number, amount: number) {
  if (!Number.isInteger(amount) || amount <= 0) throw new Error("مبلغ پیشنهاد معتبر نیست.");
  if (amount >= listPrice) throw new Error("مبلغ پیشنهاد باید کمتر از قیمت آگهی باشد.");
  if (amount < Math.ceil(listPrice * MIN_OFFER_FRACTION)) {
    throw new Error(`پیشنهاد نمی‌تواند کمتر از ${Math.ceil(listPrice * MIN_OFFER_FRACTION).toLocaleString("en-US")} تومان باشد.`);
  }
  return amount;
}

/** Buyer and seller can never be the same account, and only active listings accept offers. */
export function assertOfferable(item: { sellerId: string; status: string; price: number }, buyerId: string, amount: number) {
  if (item.sellerId === buyerId) throw new Error("برای آگهی خودت نمی‌توانی پیشنهاد بدهی.");
  if (item.status !== "ACTIVE") throw new Error("فقط آگهی فعال پیشنهاد می‌پذیرد.");
  return validateOfferAmount(item.price, amount);
}

export function isOfferExpired(offer: { expiresAt: Date; status: string }, now = new Date()) {
  return offer.status === "PENDING" && offer.expiresAt.getTime() <= now.getTime();
}

export function effectiveOfferStatus(offer: { expiresAt: Date; status: string }, now = new Date()) {
  return isOfferExpired(offer, now) ? "EXPIRED" : offer.status;
}

/** Bundle pricing: sum active items from a single seller, then apply the seller discount without going negative. */
export function calculateBundleTotal(items: { price: number; status: string; sellerId: string }[], discountPercent = 0) {
  if (!items.length) throw new Error("ست خالی است.");
  if (new Set(items.map((item) => item.sellerId)).size > 1) throw new Error("همهٔ کالاهای ست باید از یک فروشنده باشند.");
  if (items.some((item) => item.status !== "ACTIVE")) throw new Error("یکی از کالاهای ست دیگر فعال نیست.");
  const discount = Math.min(50, Math.max(0, Math.round(discountPercent)));
  const subtotal = items.reduce((sum, item) => sum + item.price, 0);
  const discountAmount = Math.round((subtotal * discount) / 100);
  return { subtotal, discountAmount, total: subtotal - discountAmount, count: items.length };
}
