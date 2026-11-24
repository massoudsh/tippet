import { prisma } from "./prisma";
import { assertOfferable, effectiveOfferStatus, offerLifetimeMs } from "./offers";

export async function createOffer(buyerId: string, itemId: string, amount: number) {
  const item = await prisma.item.findUnique({ where: { id: itemId }, select: { id: true, sellerId: true, status: true, price: true, title: true } });
  if (!item) throw new Error("آگهی پیدا نشد.");
  assertOfferable(item, buyerId, amount);

  const pending = await prisma.offer.findFirst({ where: { itemId, buyerId, status: "PENDING", expiresAt: { gt: new Date() } } });
  if (pending) throw new Error("برای این آگهی پیشنهاد باز داری؛ تا پاسخ فروشنده صبر کن.");

  const [offer] = await prisma.$transaction([
    prisma.offer.create({
      data: { itemId, buyerId, sellerId: item.sellerId, amount, expiresAt: new Date(Date.now() + offerLifetimeMs) },
    }),
    prisma.notification.create({
      data: { userId: item.sellerId, type: "OFFER_RECEIVED", title: "پیشنهاد قیمت جدید", body: item.title, itemId },
    }),
  ]);
  return offer;
}

export async function decideOffer(userId: string, offerId: string, action: "ACCEPT" | "DECLINE") {
  const offer = await prisma.offer.findUnique({ where: { id: offerId }, include: { item: { select: { title: true, status: true } } } });
  if (!offer) throw new Error("پیشنهاد پیدا نشد.");
  if (offer.sellerId !== userId) throw new Error("درخواست پیشنهاد متعلق به تو نیست.");
  if (effectiveOfferStatus(offer) !== "PENDING") throw new Error("این پیشنهاد دیگر قابل پاسخ نیست.");

  const status = action === "ACCEPT" ? "ACCEPTED" : "DECLINED";
  const [updated] = await prisma.$transaction([
    prisma.offer.update({ where: { id: offer.id }, data: { status } }),
    prisma.notification.create({
      data: {
        userId: offer.buyerId,
        type: status === "ACCEPTED" ? "OFFER_ACCEPTED" : "OFFER_DECLINED",
        title: status === "ACCEPTED" ? "فروشنده پیشنهاد تو را پذیرفت" : "فروشنده پیشنهاد تو را رد کرد",
        body: offer.item.title,
        itemId: offer.itemId,
      },
    }),
  ]);
  return updated;
}

export async function withdrawOffer(userId: string, offerId: string) {
  const result = await prisma.offer.updateMany({
    where: { id: offerId, buyerId: userId, status: "PENDING" },
    data: { status: "WITHDRAWN" },
  });
  if (!result.count) throw new Error("پیشنهاد باز برای بازگرداندن پیدا نشد.");
}

export async function listOffersForSeller(sellerId: string) {
  const offers = await prisma.offer.findMany({
    where: { sellerId, status: { in: ["PENDING", "ACCEPTED", "DECLINED"] } },
    include: { item: { select: { id: true, title: true, price: true } }, buyer: { select: { name: true, phone: true } } },
    orderBy: { createdAt: "desc" },
    take: 50,
  });
  return offers.map((offer) => ({ ...offer, status: effectiveOfferStatus(offer) }));
}
