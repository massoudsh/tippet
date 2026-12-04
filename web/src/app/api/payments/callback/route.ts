import { NextResponse } from "next/server";
import { completePayment } from "@/lib/orderService";

function appBase(request: Request) {
  return process.env.PUBLIC_BASE_URL?.trim() || new URL(request.url).origin;
}

/** Gateway return URL. Zarinpal sends `Authority`/`Status`; the mock gateway sends lowercase names. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const authority = url.searchParams.get("Authority") ?? url.searchParams.get("authority");
  const status = url.searchParams.get("Status") ?? url.searchParams.get("status") ?? "NOK";
  const base = appBase(request);

  if (!authority) return NextResponse.redirect(new URL("/orders?payment=missing", base));

  try {
    const orderId = await completePayment(authority, status);
    return NextResponse.redirect(new URL(`/orders/${orderId}?payment=${status.toUpperCase() === "OK" ? "ok" : "cancelled"}`, base));
  } catch {
    return NextResponse.redirect(new URL("/orders?payment=failed", base));
  }
}
