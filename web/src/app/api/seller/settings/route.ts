import { NextResponse } from "next/server";
import { z } from "zod";
import { getSessionUser } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

const settingsSchema = z.object({
  bundleDiscountPercent: z.number().int().min(0).max(50),
  bundleMinItems: z.number().int().min(2).max(10),
});

export async function GET() {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const settings = await prisma.user.findUnique({ where: { id: user.id }, select: { bundleDiscountPercent: true, bundleMinItems: true } });
  return NextResponse.json({ settings });
}

export async function PUT(request: Request) {
  const user = await getSessionUser();
  if (!user) return NextResponse.json({ error: "ورود لازم است." }, { status: 401 });
  const parsed = settingsSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) return NextResponse.json({ error: "تخفیف باید بین ۰ تا ۵۰ درصد و حداقل ۲ کالا باشد." }, { status: 400 });
  const settings = await prisma.user.update({ where: { id: user.id }, data: parsed.data, select: { bundleDiscountPercent: true, bundleMinItems: true } });
  return NextResponse.json({ settings });
}
