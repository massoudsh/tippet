import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { orderCreateSchema } from "@/lib/orders";
import { createOrder, listOrders } from "@/lib/orderService";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const scope = new URL(request.url).searchParams.get("scope") === "seller" ? "seller" : "buyer";
  return NextResponse.json({ orders: await listOrders(user.id, scope) });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = orderCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "اطلاعات سفارش معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ order: await createOrder(user.id, parsed.data) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ثبت سفارش ناموفق بود." }, { status: 400 });
  }
}
