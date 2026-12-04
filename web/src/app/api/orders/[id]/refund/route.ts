import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { refundOrder } from "@/lib/orderService";

export async function POST(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  try {
    await refundOrder(params.id, user.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "بازگشت وجه ناموفق بود." }, { status: 400 });
  }
}
