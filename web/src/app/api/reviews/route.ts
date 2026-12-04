import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { reviewInputSchema } from "@/lib/reviews";
import { createReview, listSellerReviews, sellerReputation } from "@/lib/reviewService";

const sellerQuerySchema = z.object({ sellerId: z.string().uuid() });

export async function GET(request: Request) {
  const parsed = sellerQuerySchema.safeParse({ sellerId: new URL(request.url).searchParams.get("sellerId") ?? "" });
  if (!parsed.success) return NextResponse.json({ error: "فروشنده معتبر نیست." }, { status: 400 });
  const [reviews, reputation] = await Promise.all([listSellerReviews(parsed.data.sellerId), sellerReputation(parsed.data.sellerId)]);
  return NextResponse.json({ reviews, reputation });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = reviewInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "نظر معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ review: await createReview(user.id, parsed.data) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ثبت نظر ناموفق بود." }, { status: 400 });
  }
}
