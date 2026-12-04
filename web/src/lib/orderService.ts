import type { Prisma } from "@prisma/client";
import { prisma } from "./prisma";
import { autoReleaseDeadline, isAutoReleaseDue } from "./escrow";
import { canCreateOrder, computeOrderTotals, normalizeShipping, type OrderCreateInput, type ShippingInput } from "./orders";
import {
  buildCallbackUrl,
  createMockAuthority,
  isPaymentConfigured,
  requestZarinpalPayment,
  resolveGatewayName,
  verifyZarinpalPayment,
  zarinpalStartUrl,
} from "./payments";

const orderInclude = {
  item: { select: { id: true, title: true, price: true, status: true, images: { take: 1, orderBy: { order: "asc" as const }, select: { url: true } } } },
  buyer: { select: { id: true, name: true, phone: true } },
  seller: { select: { id: true, name: true, phone: true } },
  review: { select: { id: true, rating: true, body: true, createdAt: true } },
} satisfies Prisma.OrderInclude;

export async function createOrder(buyerId: string, input: OrderCreateInput) {
  const item = await prisma.item.findUnique({
    where: { id: input.itemId },
    select: { id: true, title: true, price: true, sellerId: true, status: true },
  });
  if (!item) throw new Error("کالا پیدا نشد.");

  const openOrder = await prisma.order.findFirst({
    where: { itemId: item.id, status: { in: ["AWAITING_PAYMENT", "HELD"] } },
    select: { status: true },
  });
  canCreateOrder(item, buyerId, openOrder);

  let amount = item.price;
  let offerId: string | undefined;
  if (input.offerId) {
    const offer = await prisma.offer.findUnique({ where: { id: input.offerId } });
    if (!offer || offer.buyerId !== buyerId || offer.itemId !== item.id) throw new Error("پیشنهاد پیدا نشد.");
    if (offer.status !== "ACCEPTED") throw new Error("فقط پیشنهاد پذیرفته‌شده قابل پرداخت است.");
    amount = offer.amount;
    offerId = offer.id;
  }

  const totals = computeOrderTotals(amount);
  return prisma.order.create({
    data: {
      itemId: item.id,
      buyerId,
      sellerId: item.sellerId,
      offerId,
      amount: totals.amount,
      platformFee: totals.platformFee,
      buyerTotal: totals.buyerTotal,
      shippingMethod: input.shippingMethod,
      shippingNote: input.shippingNote?.trim() || null,
      gateway: resolveGatewayName(),
    },
  });
}

export async function startOrderPayment(orderId: string, buyerId: string, baseUrl: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { item: { select: { title: true } } } });
  if (!order) throw new Error("سفارش پیدا نشد.");
  if (order.buyerId !== buyerId) throw new Error("این سفارش متعلق به تو نیست.");
  if (order.status !== "AWAITING_PAYMENT") throw new Error("این سفارش در انتظار پرداخت نیست.");

  const gateway = resolveGatewayName();
  if (!isPaymentConfigured(gateway)) throw new Error("درگاه پرداخت هنوز پیکربندی نشده است؛ با پشتیبانی تماس بگیر.");

  let authority: string;
  let redirectUrl: string;
  if (gateway === "ZARINPAL") {
    const intent = await requestZarinpalPayment({
      amountToman: order.buyerTotal,
      callbackUrl: `${baseUrl.replace(/\/$/, "")}/api/payments/callback`,
      description: `تیپت — ${order.item.title}`,
    });
    authority = intent.authority;
    redirectUrl = zarinpalStartUrl(authority);
  } else {
    authority = createMockAuthority();
    redirectUrl = buildCallbackUrl(baseUrl, authority, "OK");
  }

  await prisma.order.update({ where: { id: order.id }, data: { gateway, gatewayAuthority: authority } });
  return { redirectUrl, gateway, authority };
}

/** Called from the gateway callback. Idempotent: a repeated callback is a no-op. */
export async function completePayment(authority: string, gatewayStatus: string) {
  const order = await prisma.order.findFirst({
    where: { gatewayAuthority: authority },
    include: { item: { select: { id: true, title: true } } },
  });
  if (!order) throw new Error("تراکنش پیدا نشد.");
  if (order.status !== "AWAITING_PAYMENT") return order.id;

  // A cancelled or failed gateway return leaves the order payable so the buyer can retry.
  if (gatewayStatus.toUpperCase() !== "OK") return order.id;

  let refId: string;
  if (order.gateway === "ZARINPAL") {
    const verified = await verifyZarinpalPayment({ authority, amountToman: order.buyerTotal });
    if (!verified.ok) throw new Error(verified.message);
    refId = verified.refId ?? authority;
  } else {
    refId = `MOCK-${authority.slice(-8)}`;
  }

  const paidAt = new Date();
  const claimed = await prisma.order.updateMany({
    where: { id: order.id, status: "AWAITING_PAYMENT" },
    data: { status: "HELD", paidAt, autoReleaseAt: autoReleaseDeadline(paidAt), gatewayRefId: refId },
  });
  if (!claimed.count) return order.id;

  await prisma.$transaction([
    prisma.item.updateMany({ where: { id: order.itemId, status: "ACTIVE" }, data: { status: "RESERVED" } }),
    prisma.notification.create({
      data: { userId: order.sellerId, type: "ORDER_PAID", title: "خرید امن پرداخت شد", body: order.item.title, itemId: order.itemId, orderId: order.id },
    }),
  ]);
  return order.id;
}

export async function markOrderShipped(orderId: string, sellerId: string, input: ShippingInput) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { item: { select: { title: true } } } });
  if (!order) throw new Error("سفارش پیدا نشد.");
  if (order.sellerId !== sellerId) throw new Error("این سفارش متعلق به تو نیست.");
  if (order.status !== "HELD") throw new Error("فقط سفارش پرداخت‌شده قابل ارسال است.");
  const shipping = normalizeShipping(input);

  await prisma.$transaction([
    prisma.order.update({
      where: { id: order.id },
      data: { shippingMethod: shipping.shippingMethod, trackingCode: shipping.trackingCode, shippedAt: new Date() },
    }),
    prisma.notification.create({
      data: {
        userId: order.buyerId,
        type: "ORDER_SHIPPED",
        title: shipping.trackingCode ? "سفارش تو ارسال شد" : "فروشنده آمادهٔ تحویل حضوری است",
        body: shipping.trackingCode ? `${order.item.title} · کد رهگیری ${shipping.trackingCode}` : order.item.title,
        itemId: order.itemId,
        orderId: order.id,
      },
    }),
  ]);
}

async function releaseOrder(orderId: string, reason: "BUYER" | "AUTO") {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { item: { select: { id: true, title: true } } } });
  if (!order) throw new Error("سفارش پیدا نشد.");
  if (order.status !== "HELD") throw new Error("این سفارش در وضعیت نگهداری وجه نیست.");

  const released = await prisma.order.updateMany({
    where: { id: order.id, status: "HELD" },
    data: { status: "RELEASED", releasedAt: new Date() },
  });
  if (!released.count) return;

  await prisma.$transaction([
    prisma.item.updateMany({ where: { id: order.itemId }, data: { status: "SOLD" } }),
    prisma.notification.create({
      data: {
        userId: order.sellerId,
        type: "ORDER_RELEASED",
        title: reason === "AUTO" ? "وجه سفارش پس از مهلت تحویل آزاد شد" : "خریدار تحویل را تأیید کرد؛ وجه آزاد شد",
        body: order.item.title,
        itemId: order.itemId,
        orderId: order.id,
      },
    }),
  ]);
}

export async function confirmOrderDelivery(orderId: string, buyerId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, select: { buyerId: true } });
  if (!order) throw new Error("سفارش پیدا نشد.");
  if (order.buyerId !== buyerId) throw new Error("این سفارش متعلق به تو نیست.");
  await releaseOrder(orderId, "BUYER");
}

export async function refundOrder(orderId: string, sellerId: string) {
  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { item: { select: { title: true } } } });
  if (!order) throw new Error("سفارش پیدا نشد.");
  if (order.sellerId !== sellerId) throw new Error("این سفارش متعلق به تو نیست.");
  if (order.status !== "HELD") throw new Error("بازگشت وجه فقط تا وقتی پول نزد تیپت است ممکن است.");

  const refunded = await prisma.order.updateMany({
    where: { id: order.id, status: "HELD" },
    data: { status: "REFUNDED", refundedAt: new Date() },
  });
  if (!refunded.count) return;

  await prisma.$transaction([
    prisma.item.updateMany({ where: { id: order.itemId, status: "RESERVED" }, data: { status: "ACTIVE" } }),
    prisma.notification.create({
      data: { userId: order.buyerId, type: "ORDER_REFUNDED", title: "وجه سفارش به تو بازگشت", body: order.item.title, itemId: order.itemId, orderId: order.id },
    }),
  ]);
}

/** No cron in this deployment, so due auto-releases are settled when an order is read. */
async function settleDue(orders: { id: string; status: string; autoReleaseAt: Date | null }[]) {
  let settled = false;
  for (const order of orders) {
    if (isAutoReleaseDue(order)) {
      await releaseOrder(order.id, "AUTO");
      settled = true;
    }
  }
  return settled;
}

export async function listOrders(userId: string, scope: "buyer" | "seller") {
  const load = () =>
    prisma.order.findMany({
      where: scope === "seller" ? { sellerId: userId } : { buyerId: userId },
      include: orderInclude,
      orderBy: { createdAt: "desc" },
      take: 40,
    });
  const orders = await load();
  return (await settleDue(orders)) ? load() : orders;
}

export async function getOrderForUser(orderId: string, userId: string) {
  const load = () => prisma.order.findUnique({ where: { id: orderId }, include: orderInclude });
  let order = await load();
  if (!order) throw new Error("سفارش پیدا نشد.");
  if (order.buyerId !== userId && order.sellerId !== userId) throw new Error("دسترسی به این سفارش نداری.");
  if (await settleDue([order])) order = await load();
  return order!;
}

export async function listOrdersForItem(itemId: string, userId: string) {
  const order = await prisma.order.findFirst({
    where: { itemId, OR: [{ buyerId: userId }, { sellerId: userId }] },
    orderBy: { createdAt: "desc" },
    select: { id: true, status: true },
  });
  return order;
}
