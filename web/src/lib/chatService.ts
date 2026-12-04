import { prisma } from "./prisma";
import { canAccessThread, normalizeMessageBody } from "./chat";

export async function openThread(userId: string, itemId: string) {
  const item = await prisma.item.findUnique({ where: { id: itemId }, select: { sellerId: true, status: true } });
  if (!item) throw new Error("کالا پیدا نشد.");
  if (item.sellerId === userId) throw new Error("برای آگهی خودت نمی‌توانی گفت‌وگو باز کنی.");
  return prisma.chatThread.upsert({
    where: { itemId_buyerId: { itemId, buyerId: userId } },
    update: {},
    create: { itemId, buyerId: userId, sellerId: item.sellerId },
  });
}

async function threadForUser(threadId: string, userId: string) {
  const thread = await prisma.chatThread.findUnique({ where: { id: threadId } });
  if (!thread) throw new Error("گفت‌وگو پیدا نشد.");
  if (!canAccessThread(thread, userId)) throw new Error("دسترسی به این گفت‌وگو نداری.");
  return thread;
}

export async function listThreads(userId: string) {
  const threads = await prisma.chatThread.findMany({
    where: { OR: [{ buyerId: userId }, { sellerId: userId }] },
    include: {
      item: { select: { id: true, title: true, price: true, images: { take: 1, orderBy: { order: "asc" }, select: { url: true } } } },
      buyer: { select: { id: true, name: true, phone: true } },
      seller: { select: { id: true, name: true, phone: true } },
      messages: { orderBy: { createdAt: "desc" }, take: 1, select: { body: true, createdAt: true, senderId: true } },
    },
    orderBy: { updatedAt: "desc" },
    take: 50,
  });
  if (!threads.length) return [];

  const unread = await prisma.chatMessage.groupBy({
    by: ["threadId"],
    where: { threadId: { in: threads.map((thread) => thread.id) }, senderId: { not: userId }, readAt: null },
    _count: { _all: true },
  });
  const unreadByThread = new Map(unread.map((row) => [row.threadId, row._count._all]));

  return threads.map((thread) => {
    const iAmBuyer = thread.buyerId === userId;
    const counterpart = iAmBuyer ? thread.seller : thread.buyer;
    return {
      id: thread.id,
      role: iAmBuyer ? ("buyer" as const) : ("seller" as const),
      item: thread.item,
      counterpart: { id: counterpart.id, name: counterpart.name, phone: counterpart.phone },
      lastMessage: thread.messages[0] ?? null,
      unread: unreadByThread.get(thread.id) ?? 0,
      updatedAt: thread.updatedAt,
    };
  });
}

export async function listMessages(threadId: string, userId: string) {
  await threadForUser(threadId, userId);
  const messages = await prisma.chatMessage.findMany({
    where: { threadId },
    orderBy: { createdAt: "asc" },
    take: 200,
    include: { sender: { select: { id: true, name: true } } },
  });
  // Opening a thread marks the other side's messages as read.
  await prisma.chatMessage.updateMany({
    where: { threadId, senderId: { not: userId }, readAt: null },
    data: { readAt: new Date() },
  });
  return messages;
}

export async function sendMessage(threadId: string, userId: string, rawBody: string) {
  const thread = await threadForUser(threadId, userId);
  const body = normalizeMessageBody(rawBody);
  const recipientId = thread.buyerId === userId ? thread.sellerId : thread.buyerId;

  const [message] = await prisma.$transaction([
    prisma.chatMessage.create({ data: { threadId, senderId: userId, body } }),
    prisma.chatThread.update({ where: { id: threadId }, data: { updatedAt: new Date() } }),
  ]);

  // Avoid a notification per message: one unread chat ping per thread is enough.
  const recentPing = await prisma.notification.findFirst({
    where: { userId: recipientId, threadId, type: "NEW_MESSAGE", readAt: null, createdAt: { gte: new Date(Date.now() - 15 * 60 * 1000) } },
    select: { id: true },
  });
  if (!recentPing) {
    await prisma.notification.create({
      data: { userId: recipientId, type: "NEW_MESSAGE", title: "پیام جدید در تیپت", body: body.slice(0, 120), itemId: thread.itemId, threadId },
    });
  }

  return message;
}
