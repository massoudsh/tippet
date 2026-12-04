import { z } from "zod";

export const reviewInputSchema = z.object({
  orderId: z.string().uuid("سفارش معتبر نیست."),
  rating: z.coerce.number().int().min(1, "امتیاز بین ۱ تا ۵ است.").max(5, "امتیاز بین ۱ تا ۵ است."),
  body: z.string().trim().max(600).optional(),
});

export type ReviewInput = z.infer<typeof reviewInputSchema>;

export type ReviewSummary = { count: number; average: number | null; distribution: Record<1 | 2 | 3 | 4 | 5, number> };

/** Ratings only exist for released orders, so the summary can be shown as verified. */
export function canReviewOrder(
  order: { status: string; buyerId: string; releasedAt: Date | null },
  userId: string,
  existingReview: { id: string } | null,
) {
  if (order.buyerId !== userId) throw new Error("فقط خریدار می‌تواند نظر بدهد.");
  if (order.status !== "RELEASED" || !order.releasedAt) throw new Error("پس از تحویل و آزادسازی وجه می‌توانی نظر بدهی.");
  if (existingReview) throw new Error("برای این سفارش قبلاً نظر ثبت کرده‌ای.");
}

export function summarizeReviews(ratings: readonly number[]): ReviewSummary {
  const distribution = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } as ReviewSummary["distribution"];
  let sum = 0;
  for (const rating of ratings) {
    const bucket = Math.min(5, Math.max(1, Math.round(rating))) as 1 | 2 | 3 | 4 | 5;
    distribution[bucket] += 1;
    sum += bucket;
  }
  return {
    count: ratings.length,
    average: ratings.length ? Math.round((sum / ratings.length) * 10) / 10 : null,
    distribution,
  };
}

export function normalizeReviewBody(body?: string) {
  const trimmed = body?.trim();
  return trimmed ? trimmed : null;
}
