import { NextResponse } from "next/server";
import { getSessionUser } from "@/lib/auth";
import { listNotifications, markNotificationsRead } from "@/lib/social";

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  return NextResponse.json(await listNotifications(user.id));
}

export async function PATCH() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  await markNotificationsRead(user.id);
  return NextResponse.json({ ok: true });
}
