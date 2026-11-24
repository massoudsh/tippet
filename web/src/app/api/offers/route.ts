import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { offerCreateSchema } from "@/lib/offers";
import { createOffer, listOffersForSeller } from "@/lib/offerService";

export async function GET(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const scope = new URL(request.url).searchParams.get("scope");
  if (scope !== "seller") return NextResponse.json({ offers: [] });
  return NextResponse.json({ offers: await listOffersForSeller(user.id) });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = offerCreateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "مبلغ یا کالا معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ offer: await createOffer(user.id, parsed.data.itemId, parsed.data.amount) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ثبت پیشنهاد ناموفق بود." }, { status: 400 });
  }
}
