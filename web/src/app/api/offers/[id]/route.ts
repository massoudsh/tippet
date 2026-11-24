import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { decideOffer, withdrawOffer } from "@/lib/offerService";

const decisionSchema = z.object({ action: z.enum(["ACCEPT", "DECLINE"]) });

export async function PATCH(request: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = decisionSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "پاسخ معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ offer: await decideOffer(user.id, params.id, parsed.data.action) });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "پاسخ به پیشنهاد ناموفق بود." }, { status: 400 });
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  try {
    await withdrawOffer(user.id, params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "بازگرداندن پیشنهاد ناموفق بود." }, { status: 400 });
  }
}
