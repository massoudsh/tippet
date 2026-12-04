import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { listThreads, openThread } from "@/lib/chatService";

const openSchema = z.object({ itemId: z.string().uuid("کالای انتخابی معتبر نیست.") });

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  return NextResponse.json({ threads: await listThreads(user.id) });
}

export async function POST(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = openSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "کالای انتخابی معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ thread: await openThread(user.id, parsed.data.itemId) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "باز کردن گفت‌وگو ناموفق بود." }, { status: 400 });
  }
}
