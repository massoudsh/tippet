import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { deleteSavedSearch, markSearchSeen } from "@/lib/social";

export async function PATCH(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  try {
    await markSearchSeen(user.id, params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "به‌روزرسانی ناموفق بود." }, { status: 404 });
  }
}

export async function DELETE(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  try {
    await deleteSavedSearch(user.id, params.id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "حذف ناموفق بود." }, { status: 404 });
  }
}
