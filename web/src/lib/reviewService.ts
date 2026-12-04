import { prisma } from "./prisma";
import { canReviewOrder, normalizeReviewBody, summarizeReviews, type ReviewInput } from "./reviews";

export async function createReview(authorId: string, input: ReviewInput) {
  const order = await prisma.order.findUnique({
    where: { id: input.orderId },
    include: { review: { select: { id: true } }, item: { select: { title: true } } },
  });
  if (!order) throw new Error("سفارش پیدا نشد.");
  canReviewOrder(order, authorId, order.review);

  const review = await prisma.review.create({
    data: {
      orderId: order.id,
      itemId: order.itemId,
      authorId,
      sellerId: order.sellerId,
      rating: input.rating,
      body: normalizeReviewBody(input.body),
    },
  });

  await prisma.notification.create({
    data: {
      userId: order.sellerId,
      type: "NEW_REVIEW",
      title: "نظر جدید برای یکی از فروش‌های تو",
      body: `${order.item.title} · ${input.rating} از ۵`,
      itemId: order.itemId,
      orderId: order.id,
    },
  });

  return review;
}

/** Reputation is computed only from reviews attached to released orders. */
export async function sellerReputation(sellerId: string) {
  const [ratings, completedSales, seller] = await Promise.all([
    prisma.review.findMany({ where: { sellerId }, select: { rating: true }, take: 500 }),
    prisma.order.count({ where: { sellerId, status: "RELEASED" } }),
    prisma.user.findUnique({ where: { id: sellerId }, select: { phoneVerifiedAt: true, createdAt: true } }),
  ]);
  return {
    ...summarizeReviews(ratings.map((review) => review.rating)),
    completedSales,
    phoneVerified: Boolean(seller?.phoneVerifiedAt),
    memberSince: seller?.createdAt ?? null,
  };
}

export async function listSellerReviews(sellerId: string, take = 8) {
  return prisma.review.findMany({
    where: { sellerId },
    include: {
      author: { select: { name: true } },
      item: { select: { id: true, title: true } },
    },
    orderBy: { createdAt: "desc" },
    take,
  });
}
