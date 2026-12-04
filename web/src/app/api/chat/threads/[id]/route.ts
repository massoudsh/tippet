import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { listMessages, sendMessage } from "@/lib/chatService";

const messageSchema = z.object({ body: z.string().min(1).max(1000) });

export async function GET(_: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  try {
    return NextResponse.json({ messages: await listMessages(params.id, user.id), viewerId: user.id });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "گفت‌وگو پیدا نشد." }, { status: 404 });
  }
}

export async function POST(request: Request, { params }: { params: { id: string } }) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = messageSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "متن پیام معتبر نیست." }, { status: 400 });
  try {
    return NextResponse.json({ message: await sendMessage(params.id, user.id, parsed.data.body) }, { status: 201 });
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "ارسال پیام ناموفق بود." }, { status: 400 });
  }
}
