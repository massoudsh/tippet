import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listSavedSearches, savedSearchInputSchema, saveSearch } from "@/lib/social";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  return NextResponse.json({ searches: await listSavedSearches(user.id) });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = savedSearchInputSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: parsed.error.issues[0]?.message ?? "جست‌وجو معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ search: await saveSearch(user.id, parsed.data) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ذخیرهٔ جست‌وجو ناموفق بود." }, { status: 400 });
  }
}
