import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { startOrderPayment } from "@/lib/orderService";

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const baseUrl = process.env.PUBLIC_BASE_URL?.trim() || new URL(request.url).origin;
  try {
    return NextResponse.json(await startOrderPayment(params.id, user.id, baseUrl));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "شروع پرداخت ناموفق بود." }, { status: 400 });
  }
}
