import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { bundleSchema, priceBundle } from "@/lib/social";

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = bundleSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "ست معتبر نیست." }, { status: 400 });
  try {
    const bundle = await priceBundle(parsed.data);
    if (bundle.items.some((item) => item.sellerId === user.id)) throw new Error("کالای خودت را نمی‌توانی در ست بخری.");
    return NextResponse.json({ bundle });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "محاسبهٔ ست ناموفق بود." }, { status: 400 });
  }
}
