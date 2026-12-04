"use client";

import { useCallback, useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/input";
import { orderStatusLabels, shippingMethodLabels } from "@/lib/product-labels";
import { fa, formatToman } from "@/lib/utils";

type Order = {
  id: string;
  amount: number;
  buyerTotal: number;
  status: "AWAITING_PAYMENT" | "HELD" | "RELEASED" | "REFUNDED" | "CANCELLED";
  shippingMethod: "PICKUP" | "POST" | "TIPAX";
  trackingCode: string | null;
  shippedAt: string | null;
  releasedAt: string | null;
  createdAt: string;
  item: { id: string; title: string; price: number; images: { url: string }[] };
  buyer: { id: string; name: string | null; phone: string };
  seller: { id: string; name: string | null; phone: string };
  review: { id: string; rating: number } | null;
};

const statusVariant = {
  AWAITING_PAYMENT: "warning",
  HELD: "brand",
  RELEASED: "success",
  REFUNDED: "secondary",
  CANCELLED: "destructive",
} as const;

export function OrdersBoard({ paymentNotice }: { paymentNotice?: string }) {
  const [scope, setScope] = useState<"buyer" | "seller">("buyer");
  const [orders, setOrders] = useState<Order[] | null>(null);
  const [error, setError] = useState("");
  const [authError, setAuthError] = useState(false);
  const [busy, setBusy] = useState("");

  const load = useCallback(async (nextScope: "buyer" | "seller") => {
    setOrders(null); setError("");
    const response = await fetch(`/api/orders?scope=${nextScope}`);
    if (response.status === 401) return setAuthError(true);
    if (!response.ok) return setError("بارگذاری سفارش‌ها ناموفق بود.");
    setOrders((await response.json()).orders);
  }, []);

  useEffect(() => { void load(scope); }, [load, scope]);

  async function act(order: Order, action: "pay" | "confirm" | "refund") {
    setBusy(order.id); setError("");
    const response = await fetch(`/api/orders/${order.id}/${action}`, { method: "POST" });
    const payload = await response.json().catch(() => ({}));
    if (action === "pay" && response.ok) return window.location.assign(payload.redirectUrl);
    setBusy("");
    if (!response.ok) return setError(payload.error || "عملیات ناموفق بود.");
    await load(scope);
  }

  return (
    <div className="space-y-5">
      {paymentNotice === "ok" && <Alert variant="success">پرداخت تأیید شد و مبلغ نزد تیپت نگه داشته می‌شود.</Alert>}
      {paymentNotice === "cancelled" && <Alert variant="warning">پرداخت لغو شد؛ سفارش در انتظار پرداخت ماند.</Alert>}
      {paymentNotice === "failed" && <Alert variant="destructive">تأیید پرداخت ناموفق بود. اگر مبلغ کم شده، با پشتیبانی تماس بگیر.</Alert>}
      {authError && <EmptyState title="برای دیدن سفارش‌ها وارد شو" description="خریدها و فروش‌ها فقط برای دو طرف معامله نمایش داده می‌شود." action={<LinkButton href="/auth?next=/orders" variant="brand">ورود با موبایل</LinkButton>} />}
      {error && <Alert variant="destructive">{error}</Alert>}

      <div className="flex gap-2" role="tablist" aria-label="نوع سفارش">
        <Button role="tab" aria-selected={scope === "buyer"} variant={scope === "buyer" ? "default" : "outline"} onClick={() => setScope("buyer")}>خریدهای من</Button>
        <Button role="tab" aria-selected={scope === "seller"} variant={scope === "seller" ? "default" : "outline"} onClick={() => setScope("seller")}>فروش‌های من</Button>
      </div>

      {!orders && !authError && !error && <p role="status">در حال بارگذاری…</p>}
      {orders && !orders.length && <EmptyState title={scope === "buyer" ? "هنوز خریدی نداری" : "هنوز فروشی نداری"} description="از صفحهٔ آگهی روی «خرید امن» بزن تا اولین سفارش ساخته شود." action={<LinkButton href="/feed" variant="brand">دیدن آگهی‌ها</LinkButton>} />}

      <ul className="space-y-3">
        {orders?.map((order) => {
          const counterpart = scope === "buyer" ? order.seller : order.buyer;
          return (
            <li key={order.id}>
              <Card>
                <CardContent className="space-y-3 p-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div>
                      <LinkButton href={`/orders/${order.id}`} variant="ghost" size="sm" className="px-0">{order.item.title}</LinkButton>
                      <p className="text-sm text-muted-foreground">
                        {scope === "buyer" ? "فروشنده" : "خریدار"}: {counterpart.name ?? counterpart.phone} · {fa(new Date(order.createdAt).toLocaleDateString("fa-IR"))}
                      </p>
                    </div>
                    <Badge variant={statusVariant[order.status]}>{orderStatusLabels[order.status]}</Badge>
                  </div>
                  <p className="text-sm">مبلغ {formatToman(order.buyerTotal)} · {shippingMethodLabels[order.shippingMethod]}{order.trackingCode ? ` · رهگیری ${order.trackingCode}` : ""}</p>

                  <div className="flex flex-wrap gap-2">
                    {scope === "buyer" && order.status === "AWAITING_PAYMENT" && (
                      <Button size="sm" variant="brand" loading={busy === order.id} onClick={() => act(order, "pay")}>پرداخت</Button>
                    )}
                    {scope === "buyer" && order.status === "HELD" && (
                      <Button size="sm" variant="brand" loading={busy === order.id} onClick={() => act(order, "confirm")}>تأیید تحویل و آزادسازی وجه</Button>
                    )}
                    {scope === "seller" && order.status === "HELD" && (
                      <Button size="sm" variant="outline" loading={busy === order.id} onClick={() => act(order, "refund")}>بازگشت وجه</Button>
                    )}
                    {scope === "buyer" && order.status === "RELEASED" && !order.review && (
                      <LinkButton href={`/orders/${order.id}#review`} size="sm" variant="outline">ثبت نظر</LinkButton>
                    )}
                    <LinkButton href={`/orders/${order.id}`} size="sm" variant="ghost">جزئیات</LinkButton>
                  </div>

                  {scope === "seller" && order.status === "HELD" && !order.shippedAt && <ShipForm order={order} onDone={() => load(scope)} />}
                </CardContent>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function ShipForm({ order, onDone }: { order: Order; onDone: () => void }) {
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
    onDone();
  }

  return (
    <div className="space-y-2 rounded-control border border-border bg-secondary/40 p-3">
      <p className="text-sm font-semibold">ثبت ارسال</p>
      <div className="flex flex-wrap items-end gap-2">
        <Field label="روش" htmlFor={`method-${order.id}`}>
          <select id={`method-${order.id}`} className="min-h-11 rounded-control border border-input bg-background px-3" value={method} onChange={(event) => setMethod(event.target.value as typeof method)}>
            <option value="PICKUP">تحویل حضوری</option>
            <option value="POST">پست پیشتاز</option>
            <option value="TIPAX">تیپاکس</option>
          </select>
        </Field>
        {method !== "PICKUP" && (
          <Field label="کد رهگیری" htmlFor={`tracking-${order.id}`}>
            <Input id={`tracking-${order.id}`} dir="ltr" value={tracking} onChange={(event) => setTracking(event.target.value)} />
          </Field>
        )}
        <Button size="sm" variant="brand" loading={loading} onClick={submit}>ثبت</Button>
      </div>
      {error && <p role="alert" className="text-sm text-destructive">{error}</p>}
    </div>
  );
}
