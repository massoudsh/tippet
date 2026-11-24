import { ItemStatus } from "@prisma/client";
import { z } from "zod";
import { prisma } from "./prisma";
import { calculateBundleTotal } from "./offers";

export const savedSearchInputSchema = z.object({
  label: z.string().trim().min(1).max(60),
  q: z.string().trim().max(100).optional(),
  city: z.string().trim().max(64).optional(),
  category: z.string().trim().max(64).optional(),
  size: z.string().trim().max(32).optional(),
  maxPrice: z.preprocess((value) => value === "" ? undefined : value, z.coerce.number().int().positive().optional()),
});

export function normalizeSavedSearch(input: z.infer<typeof savedSearchInputSchema>) {
  const blank = (value?: string) => (value?.trim() ? value.trim() : null);
  if (!input.q && !input.city && !input.category && !input.size && !input.maxPrice) {
    throw new Error("حداقل یک فیلتر برای ذخیرهٔ جست‌وجو لازم است.");
  }
  return {
    label: input.label.trim(),
    query: blank(input.q),
    city: blank(input.city),
    category: blank(input.category),
    size: blank(input.size),
    maxPrice: input.maxPrice ?? null,
  };
}

export async function saveSearch(userId: string, input: z.infer<typeof savedSearchInputSchema>) {
  const data = normalizeSavedSearch(input);
  // Nullable filter columns cannot be used in a Prisma compound unique, so match explicitly.
  const existing = await prisma.savedSearch.findFirst({
    where: { userId, query: data.query, city: data.city, category: data.category, size: data.size, maxPrice: data.maxPrice },
  });
  if (existing) return prisma.savedSearch.update({ where: { id: existing.id }, data: { label: data.label, lastSeenAt: new Date() } });
  return prisma.savedSearch.create({ data: { userId, ...data } });
}

export async function listSavedSearches(userId: string) {
  const searches = await prisma.savedSearch.findMany({ where: { userId }, orderBy: { createdAt: "desc" } });
  const counts = await Promise.all(
    searches.map((search) =>
      prisma.item.count({
        where: {
          status: ItemStatus.ACTIVE,
          createdAt: { gt: search.lastSeenAt },
          ...(search.query ? { OR: [
            { title: { contains: search.query, mode: "insensitive" as const } },
            { description: { contains: search.query, mode: "insensitive" as const } },
            { brand: { contains: search.query, mode: "insensitive" as const } },
          ] } : {}),
          ...(search.city ? { city: search.city } : {}),
          ...(search.category ? { category: { name: search.category } } : {}),
          ...(search.size ? { size: search.size } : {}),
          ...(search.maxPrice ? { price: { lte: search.maxPrice } } : {}),
        },
      }),
    ),
  );
  return searches.map((search, index) => ({ ...search, newCount: counts[index] }));
}

/** Viewing a saved search resets its "+N new" counter, matching Vinted's behaviour. */
export async function markSearchSeen(userId: string, id: string) {
  const result = await prisma.savedSearch.updateMany({ where: { id, userId }, data: { lastSeenAt: new Date() } });
  if (!result.count) throw new Error("جست‌وجو پیدا نشد.");
}

export async function deleteSavedSearch(userId: string, id: string) {
  const result = await prisma.savedSearch.deleteMany({ where: { id, userId } });
  if (!result.count) throw new Error("جست‌وجو پیدا نشد.");
}

export async function toggleFollow(followerId: string, sellerId: string) {
  if (followerId === sellerId) throw new Error("نمی‌توانی خودت را دنبال کنی.");
  const existing = await prisma.sellerFollow.findUnique({ where: { followerId_sellerId: { followerId, sellerId } } });
  if (existing) {
    await prisma.sellerFollow.delete({ where: { id: existing.id } });
    return { following: false };
  }
  await prisma.sellerFollow.create({ data: { followerId, sellerId } });
  return { following: true };
}

/** Followers are notified when a seller publishes a new active listing. */
export async function notifyFollowersOfNewItem(itemId: string, sellerId: string, title: string) {
  const followers = await prisma.sellerFollow.findMany({ where: { sellerId }, select: { followerId: true } });
  if (!followers.length) return 0;
  await prisma.notification.createMany({
    data: followers.map((follow) => ({
      userId: follow.followerId,
      type: "NEW_FOLLOWING_ITEM" as const,
      title: "فروشندهٔ دنبال‌شدهٔ تو آگهی جدید گذاشت",
      body: title,
      itemId,
    })),
  });
  return followers.length;
}

export const bundleSchema = z.object({
  itemIds: z.array(z.string().uuid()).min(1).max(10).refine((ids) => new Set(ids).size === ids.length, "کالاهای ست تکراری هستند."),
  discountPercent: z.number().int().min(0).max(50).default(0),
});

export async function priceBundle(input: z.infer<typeof bundleSchema>) {
  const items = await prisma.item.findMany({
    where: { id: { in: input.itemIds } },
    select: { id: true, sellerId: true, price: true, status: true, title: true, images: { take: 1, orderBy: { order: "asc" }, select: { url: true } } },
  });
  if (items.length !== input.itemIds.length) throw new Error("یکی از کالاهای ست پیدا نشد.");
  // A seller's configured discount applies only once the bundle reaches their minimum item count.
  const seller = await prisma.user.findUnique({ where: { id: items[0].sellerId }, select: { bundleDiscountPercent: true, bundleMinItems: true } });
  const discount = seller && items.length >= seller.bundleMinItems ? Math.max(input.discountPercent, seller.bundleDiscountPercent) : input.discountPercent;
  return { ...calculateBundleTotal(items, discount), items };
}

export async function listNotifications(userId: string) {
  const [items, unread] = await Promise.all([
    prisma.notification.findMany({ where: { userId }, orderBy: { createdAt: "desc" }, take: 30 }),
    prisma.notification.count({ where: { userId, readAt: null } }),
  ]);
  return { items, unread };
}

export async function markNotificationsRead(userId: string) {
  return prisma.notification.updateMany({ where: { userId, readAt: null }, data: { readAt: new Date() } });
}
