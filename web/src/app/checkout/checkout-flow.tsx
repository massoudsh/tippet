"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { shippingMethodLabels } from "@/lib/product-labels";
import { formatToman } from "@/lib/utils";

type CheckoutItem = { id: string; title: string; price: number; sellerName: string; imageUrl: string | null };
type AcceptedOffer = { id: string; amount: number } | null;

export function CheckoutFlow({
  item,
  offer,
  feeRate,
  gateway,
  gatewayConfigured,
}: {
  item: CheckoutItem;
  offer: AcceptedOffer;
  feeRate: number;
  gateway: "MOCK" | "ZARINPAL";
  gatewayConfigured: boolean;
}) {
  const amount = offer?.amount ?? item.price;
  const platformFee = Math.round(amount * feeRate);
  const buyerTotal = amount + platformFee;
  const [shippingMethod, setShippingMethod] = useState<"PICKUP" | "POST" | "TIPAX">("PICKUP");
  const [shippingNote, setShippingNote] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setError(""); setLoading(true);
    try {
      const created = await fetch("/api/orders", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ itemId: item.id, offerId: offer?.id, shippingMethod, shippingNote: shippingNote || undefined }),
      });
      const payload = await created.json();
      if (created.status === 401) throw new Error("برای پرداخت ابتدا وارد شو.");
      if (!created.ok) throw new Error(payload.error || "ثبت سفارش ناموفق بود.");

      const paid = await fetch(`/api/orders/${payload.order.id}/pay`, { method: "POST" });
      const payment = await paid.json();
      if (!paid.ok) throw new Error(payment.error || "شروع پرداخت ناموفق بود.");
      window.location.assign(payment.redirectUrl);
    } catch (err) {
      setError(err instanceof Error ? err.message : "شروع پرداخت ناموفق بود.");
      setLoading(false);
    }
  }

  return (
    <div className="grid gap-4 lg:grid-cols-[1.05fr_0.95fr]">
      <Card>
        <CardContent className="space-y-5 p-5">
          <div className="flex items-center gap-3">
            <div aria-hidden className="h-20 w-20 shrink-0 rounded-control bg-gradient-to-br from-sky-200 via-slate-200 to-zinc-300" style={item.imageUrl ? { backgroundImage: `url(${item.imageUrl})`, backgroundSize: "cover", backgroundPosition: "center" } : undefined} />
            <div>
              <p className="text-sm text-muted-foreground">فروشنده: {item.sellerName}</p>
              <h2 className="text-xl font-semibold">{item.title}</h2>
              {offer && <p className="text-sm text-brand">قیمت بر اساس پیشنهاد پذیرفته‌شده</p>}
            </div>
          </div>

          <fieldset className="space-y-2">
            <legend className="text-sm font-semibold">روش تحویل</legend>
            <div className="grid gap-2 sm:grid-cols-3">
              {(["PICKUP", "POST", "TIPAX"] as const).map((method) => (
                <label key={method} className={`cursor-pointer rounded-control border p-3 text-sm ${shippingMethod === method ? "border-primary bg-accent/60" : "border-border"}`}>
                  <input type="radio" name="shipping" className="sr-only" checked={shippingMethod === method} onChange={() => setShippingMethod(method)} />
                  {shippingMethodLabels[method]}
                </label>
              ))}
            </div>
          </fieldset>

          <Field label="توضیح برای فروشنده (اختیاری)" htmlFor="shipping-note">
            <Input id="shipping-note" value={shippingNote} maxLength={200} onChange={(event) => setShippingNote(event.target.value)} placeholder="مثلاً: عصرها در دسترسم" />
          </Field>

          <Alert variant="info" title="پرداخت امن چطور کار می‌کند؟">
            مبلغ تا تأیید تحویل توسط تو نزد تیپت می‌ماند. اگر کالا نرسد یا مطابق آگهی نباشد، فروشنده می‌تواند تا قبل از تأیید، وجه را برگرداند.
          </Alert>
          {gateway === "MOCK" && (
            <Alert variant="warning" title="درگاه آزمایشی">
              این نصب روی درگاه آزمایشی است؛ پول واقعی جابه‌جا نمی‌شود. برای پرداخت واقعی، پذیرندهٔ زرین‌پال را در تنظیمات فعال کن.
            </Alert>
          )}
          {!gatewayConfigured && <Alert variant="destructive">درگاه پرداخت پیکربندی نشده و پرداخت ممکن نیست.</Alert>}
          {error && <Alert variant="destructive">{error}</Alert>}
          <Button variant="brand" size="lg" loading={loading} disabled={!gatewayConfigured} onClick={submit}>پرداخت {formatToman(buyerTotal)}</Button>
          <p className="text-xs leading-6 text-muted-foreground">با پرداخت، مبلغ نزد تیپت نگه داشته می‌شود و بعد از تأیید تحویل برای فروشنده آزاد می‌شود.</p>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-5">
          <h2 className="text-lg font-semibold">خلاصهٔ پرداخت</h2>
          <Row label="قیمت کالا" value={formatToman(amount)} />
          <Row label={`کارمزد تیپت (${Math.round(feeRate * 100)}٪)`} value={formatToman(platformFee)} />
          <div className="border-t border-border pt-3"><Row label="مبلغ قابل پرداخت" value={formatToman(buyerTotal)} strong /></div>
          <Row label="سهم فروشنده" value={formatToman(amount)} />
          <LinkButton href={`/items/${item.id}`} variant="ghost" size="sm">بازگشت به آگهی</LinkButton>
        </CardContent>
      </Card>
    </div>
  );
}

function Row({ label, value, strong = false }: { label: string; value: string; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between gap-3 text-sm ${strong ? "text-base font-bold" : ""}`}>
      <span className="text-muted-foreground">{label}</span>
      <bdi>{value}</bdi>
    </div>
  );
}
