import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { getOrderForUser } from "@/lib/orderService";

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  try {
    const order = await getOrderForUser(params.id, user.id);
    return NextResponse.json({ order, role: order.buyerId === user.id ? "buyer" : "seller" });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "سفارش پیدا نشد." }, { status: 404 });
  }
}
