"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Field, Input } from "@/components/ui/input";
import { orderStatusLabels, shippingMethodLabels } from "@/lib/product-labels";
import { fa, formatToman } from "@/lib/utils";

type Role = "buyer" | "seller";
type Order = {
  id: string;
  amount: number;
  platformFee: number;
  buyerTotal: number;
  status: "AWAITING_PAYMENT" | "HELD" | "RELEASED" | "REFUNDED" | "CANCELLED";
  shippingMethod: "PICKUP" | "POST" | "TIPAX";
  shippingNote: string | null;
  trackingCode: string | null;
  gatewayRefId: string | null;
  paidAt: string | null;
  shippedAt: string | null;
  releasedAt: string | null;
  autoReleaseAt: string | null;
  createdAt: string;
  item: { id: string; title: string; images: { url: string }[] };
  buyer: { id: string; name: string | null; phone: string };
  seller: { id: string; name: string | null; phone: string };
  review: { id: string; rating: number; body: string | null } | null;
};

const statusVariant = {
  AWAITING_PAYMENT: "warning",
  HELD: "brand",
  RELEASED: "success",
  REFUNDED: "secondary",
  CANCELLED: "destructive",
} as const;

export function OrderDetail({ id, paymentNotice }: { id: string; paymentNotice?: string }) {
  const [order, setOrder] = useState<Order | null>(null);
  const [role, setRole] = useState<Role>("buyer");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    const response = await fetch(`/api/orders/${id}`);
    if (response.status === 401) return setError("برای دیدن این سفارش وارد شو.");
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return setError(payload.error || "سفارش پیدا نشد.");
    setOrder(payload.order); setRole(payload.role);
  }, [id]);

  useEffect(() => { void load(); }, [load]);

  async function act(action: "pay" | "confirm" | "refund") {
    if (!order) return;
    setBusy(true); setError("");
    const response = await fetch(`/api/orders/${order.id}/${action}`, { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    if (action === "pay" && response.ok) return window.location.assign(payload.redirectUrl);
    setBusy(false);
    if (!response.ok) return setError(payload.error || "عملیات ناموفق بود.");
    await load();
  }

  async function openChat() {
    if (!order) return;
    const response = await fetch("/api/chat/threads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemId: order.item.id }) });
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return setError(payload.error || "باز کردن گفت‌وگو ناموفق بود.");
    window.location.assign(`/chat?thread=${payload.thread.id}`);
  }

  if (error) return <Alert variant="destructive">{error}<div className="mt-2"><LinkButton href="/orders" size="sm">سفارش‌های من</LinkButton></div></Alert>;
  if (!order) return <p role="status">در حال بارگذاری…</p>;

  const counterpart = role === "buyer" ? order.seller : order.buyer;
  const steps = [
    { label: "ثبت سفارش", at: order.createdAt },
    { label: "پرداخت و نگهداری وجه", at: order.paidAt },
    { label: "ارسال", at: order.shippedAt },
    { label: order.status === "REFUNDED" ? "بازگشت وجه" : "تأیید تحویل", at: order.status === "REFUNDED" ? null : order.releasedAt },
  ];

  return (
    <div className="space-y-5">
      {paymentNotice === "ok" && <Alert variant="success">پرداخت تأیید شد؛ مبلغ نزد تیپت نگه داشته می‌شود.</Alert>}
      {paymentNotice === "cancelled" && <Alert variant="warning">پرداخت لغو شد.</Alert>}
      {error && <Alert variant="destructive">{error}</Alert>}

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <LinkButton href={`/items/${order.item.id}`} variant="ghost" size="sm" className="px-0">{order.item.title}</LinkButton>
              <p className="text-sm text-muted-foreground">{role === "buyer" ? "فروشنده" : "خریدار"}: {counterpart.name ?? counterpart.phone}</p>
            </div>
            <Badge variant={statusVariant[order.status]}>{orderStatusLabels[order.status]}</Badge>
          </div>

          <ol className="grid gap-2 sm:grid-cols-4">
            {steps.map((step, index) => (
              <li key={step.label} className={`rounded-control border p-3 text-sm ${step.at ? "border-primary/40 bg-accent/40" : "border-border text-muted-foreground"}`}>
                <span className="block text-xs text-muted-foreground">مرحله {fa(index + 1)}</span>
                <span className="font-semibold">{step.label}</span>
                {step.at && <span className="mt-1 block text-xs">{fa(new Date(step.at).toLocaleDateString("fa-IR"))}</span>}
              </li>
            ))}
          </ol>

          <dl className="grid gap-3 text-sm sm:grid-cols-2">
            <Detail label="قیمت کالا" value={formatToman(order.amount)} />
            <Detail label="کارمزد تیپت" value={formatToman(order.platformFee)} />
            <Detail label="مبلغ پرداخت‌شده" value={formatToman(order.buyerTotal)} />
            <Detail label="روش تحویل" value={shippingMethodLabels[order.shippingMethod]} />
            {order.trackingCode && <Detail label="کد رهگیری" value={order.trackingCode} />}
            {order.gatewayRefId && <Detail label="شمارهٔ مرجع پرداخت" value={order.gatewayRefId} />}
            {order.shippingNote && <Detail label="یادداشت خریدار" value={order.shippingNote} />}
            {order.status === "HELD" && order.autoReleaseAt && <Detail label="آزادسازی خودکار وجه" value={`اگر تحویل تأیید نشود، ${fa(new Date(order.autoReleaseAt).toLocaleDateString("fa-IR"))}`} />}
          </dl>

          <div className="flex flex-wrap gap-2">
            {role === "buyer" && order.status === "AWAITING_PAYMENT" && <Button variant="brand" loading={busy} onClick={() => act("pay")}>پرداخت امن</Button>}
            {role === "buyer" && order.status === "HELD" && <Button variant="brand" loading={busy} onClick={() => act("confirm")}>کالا را دریافت کردم؛ آزادسازی وجه</Button>}
            {role === "seller" && order.status === "HELD" && <Button variant="outline" loading={busy} onClick={() => act("refund")}>بازگشت وجه</Button>}
            {role === "seller" && order.status === "HELD" && !order.shippedAt && <ShipBox order={order} onDone={load} />}
            <Button variant="secondary" onClick={openChat}>گفت‌وگو با {role === "buyer" ? "فروشنده" : "خریدار"}</Button>
          </div>
          {order.status === "HELD" && role === "buyer" && <p className="text-xs leading-6 text-muted-foreground">وجه تا تأیید تو نزد تیپت است. اگر کالا نرسید، با فروشنده گفت‌وگو کن یا از او بخواه وجه را برگرداند.</p>}
        </CardContent>
      </Card>

      {role === "buyer" && order.status === "RELEASED" && (
        <div id="review">
          {order.review ? (
            <Card><CardContent className="p-5"><h2 className="font-semibold">نظر تو ثبت شده</h2><p className="mt-2 text-sm">{fa(order.review.rating)} از ۵ {order.review.body ? `— ${order.review.body}` : ""}</p></CardContent></Card>
          ) : (
            <ReviewForm orderId={order.id} onDone={load} />
          )}
        </div>
      )}
    </div>
  );
}

function ShipBox({ order, onDone }: { order: Order; onDone: () => Promise<void> }) {
  const [method, setMethod] = useState<"PICKUP" | "POST" | "TIPAX">(order.shippingMethod);
  const [tracking, setTracking] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true); setError("");
    const response = await fetch(`/api/orders/${order.id}/ship`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ shippingMethod: method, trackingCode: method === "PICKUP" ? undefined : tracking }),
    });
    const payload = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) return setError(payload.error || "ثبت ارسال ناموفق بود.");
    await onDone();
  }

  return (
    <div className="w-full space-y-2 rounded-control border border-border bg-secondary/40 p-3">
      <div className="flex flex-wrap items-end gap-2">
        <Field label="روش ارسال" htmlFor="ship-method">
          <select id="ship-method" className="min-h-11 rounded-control border border-input bg-background px-3" value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
            <option value="PICKUP">تحویل حضوری</option>
            <option value="POST">پست پیشتاز</option>
            <option value="TIPAX">تیپاکس</option>
          </select>
        </Field>
        {method !== "PICKUP" && <Field label="کد رهگیری" htmlFor="ship-tracking"><Input id="ship-tracking" dir="ltr" value={tracking} onChange={(event) => setTracking(event.target.value)} /></Field>}
        <Button size="sm" variant="brand" loading={loading} onClick={submit}>ثبت ارسال</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}

function ReviewForm({ orderId, onDone }: { orderId: string; onDone: () => Promise<void> }) {
  const [rating, setRating] = useState(5);
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function submit() {
    setLoading(true); setError("");
    const response = await fetch("/api/reviews", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ orderId, rating, body: body || undefined }) });
    const payload = await response.json().catch(() => ({}));
    setLoading(false);
    if (!response.ok) return setError(payload.error || "ثبت نظر ناموفق بود.");
    await onDone();
  }

  return (
    <Card>
      <CardContent className="space-y-3 p-5">
        <h2 className="text-lg font-semibold">تجربه‌ات از این فروش را ثبت کن</h2>
        <fieldset className="space-y-1">
          <legend className="text-sm font-medium">امتیاز</legend>
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((value) => (
              <button key={value} type="button" aria-label={`${value} از ۵`} aria-pressed={rating === value} onClick={() => setRating(value)} className={`size-11 rounded-control border text-lg ${rating >= value ? "border-amber-400 bg-amber-100 text-amber-700" : "border-border"}`}>★</button>
            ))}
          </div>
        </fieldset>
        <Field label="توضیح (اختیاری)" htmlFor="review-body">
          <textarea id="review-body" className="min-h-24 w-full rounded-control border border-input bg-background p-3" maxLength={600} value={body} onChange={(event) => setBody(event.target.value)} />
        </Field>
        {error && <Alert variant="destructive">{error}</Alert>}
        <Button variant="brand" loading={loading} onClick={submit}>ثبت نظر</Button>
        <p className="text-xs text-muted-foreground">نظر فقط بعد از تأیید تحویل ثبت می‌شود و در پروفایل فروشنده نمایش داده می‌شود.</p>
      </CardContent>
    </Card>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-control border border-border bg-field p-3">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-1 font-semibold"><bdi>{value}</bdi></dd>
    </div>
  );
}
