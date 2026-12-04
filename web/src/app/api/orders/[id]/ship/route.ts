import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { markOrderShipped } from "@/lib/orderService";
import { shippingSchema } from "@/lib/orders";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = shippingSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "اطلاعات ارسال معتبر نیست." }, { status: 400 });
  try {
    await markOrderShipped(params.id, user.id, parsed.data);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ثبت ارسال ناموفق بود." }, { status: 400 });
  }
}
