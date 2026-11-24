import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { toggleFollow } from "@/lib/social";

const followSchema = z.object({ sellerId: z.string().uuid() });

export async function GET(request: Request) {
  const user = await getSessionUser();
  const sellerId = new URL(request.url).searchParams.get("sellerId");
  if (!user || !sellerId) return NextResponse.json({ following: false });
  const { prisma } = await import("@/lib/prisma");
  const follow = await prisma.sellerFollow.findUnique({ where: { followerId_sellerId: { followerId: user.id, sellerId } } });
  return NextResponse.json({ following: Boolean(follow) });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = followSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "فروشنده معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json(await toggleFollow(user.id, parsed.data.sellerId));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "دنبال‌کردن ناموفق بود." }, { status: 400 });
  }
}
