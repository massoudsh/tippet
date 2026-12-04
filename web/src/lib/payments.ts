import { randomBytes } from "crypto";

export type PaymentGatewayName = "MOCK" | "ZARINPAL";

const ZARINPAL_BASE = "https://payment.zarinpal.com";
const ZARINPAL_SANDBOX_BASE = "https://sandbox.zarinpal.com";

/** Zarinpal charges in rial; the storefront prices everything in toman. */
export function toRial(toman: number) {
  if (!Number.isFinite(toman) || toman <= 0) throw new Error("مبلغ پرداخت معتبر نیست.");
  return Math.round(toman) * 10;
}

export function resolveGatewayName(raw = process.env.PAYMENT_GATEWAY): PaymentGatewayName {
  return raw?.trim().toLowerCase() === "zarinpal" ? "ZARINPAL" : "MOCK";
}

export function isSandbox(raw = process.env.ZARINPAL_SANDBOX) {
  return raw === "1" || raw === "true";
}

export function isPaymentConfigured(gateway: PaymentGatewayName, merchantId = process.env.ZARINPAL_MERCHANT_ID) {
  if (gateway === "ZARINPAL") return Boolean(merchantId && merchantId.trim().length >= 32);
  // Mock payments are a local-demo convenience, never a silent production fallback.
  return process.env.NODE_ENV !== "production" || process.env.PAYMENT_ALLOW_MOCK === "1";
}

export function buildCallbackUrl(baseUrl: string, authority: string, status: string) {
  const url = new URL("/api/payments/callback", baseUrl);
  url.searchParams.set("authority", authority);
  url.searchParams.set("status", status);
  return url.toString();
}

export function zarinpalStartUrl(authority: string, sandbox = isSandbox()) {
  return `${sandbox ? ZARINPAL_SANDBOX_BASE : ZARINPAL_BASE}/pg/StartPay/${encodeURIComponent(authority)}`;
}

export type GatewayResult = { ok: boolean; refId: string | null; code: number | null; message: string };

/** Zarinpal returns 100 for a fresh verification and 101 when it was already verified. */
export function classifyZarinpalCode(code: number | undefined): GatewayResult {
  if (code === 100) return { ok: true, refId: null, code, message: "پرداخت تأیید شد." };
  if (code === 101) return { ok: true, refId: null, code, message: "این پرداخت قبلاً تأیید شده بود." };
  return { ok: false, refId: null, code: code ?? null, message: "تأیید پرداخت از سوی درگاه انجام نشد." };
}

export function createMockAuthority() {
  return `mock-${randomBytes(12).toString("hex")}`;
}

function zarinpalBase() {
  return isSandbox() ? ZARINPAL_SANDBOX_BASE : ZARINPAL_BASE;
}

export async function requestZarinpalPayment(input: { amountToman: number; callbackUrl: string; description: string }) {
  const merchantId = process.env.ZARINPAL_MERCHANT_ID;
  if (!merchantId) throw new Error("شناسهٔ پذیرندهٔ زرین‌پال تنظیم نشده است.");

  const response = await fetch(`${zarinpalBase()}/pg/v4/payment/request.json`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({
      merchant_id: merchantId,
      amount: toRial(input.amountToman),
      callback_url: input.callbackUrl,
      description: input.description.slice(0, 255),
    }),
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => null)) as { data?: { code?: number; authority?: string } } | null;
  if (!response.ok || payload?.data?.code !== 100 || !payload.data.authority) {
    throw new Error("ساخت تراکنش در درگاه پرداخت ناموفق بود.");
  }
  return { authority: payload.data.authority };
}

export async function verifyZarinpalPayment(input: { authority: string; amountToman: number }) {
  const merchantId = process.env.ZARINPAL_MERCHANT_ID;
  if (!merchantId) throw new Error("شناسهٔ پذیرندهٔ زرین‌پال تنظیم نشده است.");

  const response = await fetch(`${zarinpalBase()}/pg/v4/payment/verify.json`, {
    method: "POST",
    headers: { "content-type": "application/json", accept: "application/json" },
    body: JSON.stringify({ merchant_id: merchantId, amount: toRial(input.amountToman), authority: input.authority }),
    cache: "no-store",
  });
  const payload = (await response.json().catch(() => null)) as { data?: { code?: number; ref_id?: number } } | null;
  const result = classifyZarinpalCode(payload?.data?.code);
  return { ...result, refId: payload?.data?.ref_id ? String(payload.data.ref_id) : result.refId };
}
