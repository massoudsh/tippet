"use client";

import { useCallback, useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { fa, formatToman, faNumber, faPercent } from "@/lib/utils";

type SellerItem = { id: string; title: string; price: number; status: "ACTIVE" | "RESERVED" | "SOLD" | "REMOVED"; completeness: number; views: number; contacts: number };
type Offer = { id: string; amount: number; status: "PENDING" | "ACCEPTED" | "DECLINED" | "EXPIRED"; expiresAt: string; item: { id: string; title: string; price: number }; buyer: { name: string | null; phone: string } };
type Reputation = { count: number; average: number | null; completedSales: number; phoneVerified: boolean };
type SellerOrder = { id: string; status: "AWAITING_PAYMENT" | "HELD" | "RELEASED" | "REFUNDED" | "CANCELLED"; buyerTotal: number; createdAt: string; item: { id: string; title: string }; buyer: { name: string | null; phone: string } };
const orderStatusLabels = { AWAITING_PAYMENT: "در انتظار پرداخت", HELD: "وجه نزد تیپت", RELEASED: "تکمیل‌شده", REFUNDED: "وجه بازگشت", CANCELLED: "لغو‌شده" } as const;

const statusLabels = { ACTIVE: "فعال", RESERVED: "رزرو", SOLD: "فروخته‌شده", REMOVED: "حذف‌شده" } as const;
const offerLabels = { PENDING: "در انتظار پاسخ", ACCEPTED: "پذیرفته‌شده", DECLINED: "ردشده", EXPIRED: "منقضی" } as const;

export default function SellerPage() {
  const [items, setItems] = useState<SellerItem[] | null>(null);
  const [offers, setOffers] = useState<Offer[]>([]);
  const [orders, setOrders] = useState<SellerOrder[]>([]);
  const [reputation, setReputation] = useState<Reputation | null>(null);
  const [summary, setSummary] = useState<{ active: number; sold: number; contacts: number; averageCompleteness: number } | null>(null);
  const [trustScore, setTrustScore] = useState(0);
  const [authError, setAuthError] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [busy, setBusy] = useState("");

  const load = useCallback(async () => {
    const response = await fetch("/api/seller/items");
    if (response.status === 401) return setAuthError(true);
    if (!response.ok) return setError("بارگذاری آگهی‌ها ناموفق بود.");
    const payload = await response.json();
    setItems(payload.items);
    setSummary(payload.summary);
    setTrustScore(payload.trustScore);
    setReputation(payload.reputation);
    const offerResponse = await fetch("/api/offers?scope=seller");
    if (offerResponse.ok) setOffers((await offerResponse.json()).offers);
    const orderResponse = await fetch("/api/orders?scope=seller");
    if (orderResponse.ok) setOrders((await orderResponse.json()).orders);
  }, []);

  useEffect(() => { void load(); }, [load]);

  async function decide(offer: Offer, action: "ACCEPT" | "DECLINE") {
    setBusy(offer.id); setError(""); setNotice("");
    const response = await fetch(`/api/offers/${offer.id}`, { method: "PATCH", headers: { "content-type": "application/json" }, body: JSON.stringify({ action }) });
    const payload = await response.json();
    setBusy("");
    if (!response.ok) return setError(payload.error || "پاسخ به پیشنهاد ناموفق بود.");
    setOffers(offers.map((current) => current.id === offer.id ? { ...current, status: payload.offer.status } : current));
    setNotice(action === "ACCEPT" ? "پیشنهاد پذیرفته شد؛ خریدار حالا می‌تواند پرداخت امن را از صفحهٔ آگهی انجام دهد." : "پیشنهاد رد شد.");
  }

  return (
    <AppShell active="seller" className="space-y-6">
      <PageHeader
        eyebrow="پنل فروشنده"
        title="آگهی‌ها، پیشنهادها و وضعیت فروش"
        description="همهٔ اعداد از آگهی‌های واقعی حساب تو محاسبه می‌شوند."
        actions={<LinkButton href="/seller/new" variant="brand">ثبت آگهی جدید</LinkButton>}
      />

      {authError && <EmptyState title="برای مدیریت آگهی‌ها وارد شو" description="پیشنهادهای قیمت و آمار آگهی‌ها فقط برای صاحب آگهی نمایش داده می‌شود." action={<LinkButton href="/auth?next=/seller" variant="brand">ورود با موبایل</LinkButton>} />}
      {error && <Alert variant="destructive">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}
      {!items && !authError && !error && <p role="status">در حال بارگذاری…</p>}

      {summary && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Metric title="آگهی فعال" value={faNumber(summary.active)} />
          <Metric title="فروخته‌شده" value={faNumber(summary.sold)} />
          <Metric title="درخواست تماس" value={faNumber(summary.contacts)} />
          <Metric title="کامل‌بودن" value={faPercent(summary.averageCompleteness)} />
        </div>
      )}
      {reputation && (
        <p className="text-sm text-muted-foreground">
          {reputation.average === null ? "هنوز نظری ثبت نشده" : <>امتیاز خریداران <strong>{fa(reputation.average)}</strong> از ۵ ({faNumber(reputation.count)} نظر)</>} · {faNumber(reputation.completedSales)} فروش تکمیل‌شده{reputation.phoneVerified ? " · تأییدشده با پیامک" : ""}
        </p>
      )}
      {summary && <p className="text-sm text-muted-foreground">امتیاز اعتماد آگهی {faPercent(trustScore)} — بر پایهٔ کامل‌بودن و تعامل آگهی‌ها، جدا از امتیاز خریداران.</p>}

      <Card>
        <CardContent className="space-y-4 p-5">
          <h2 className="text-xl font-semibold">پیشنهادهای قیمت</h2>
          {!offers.length ? <p className="text-sm text-muted-foreground">هنوز پیشنهادی دریافت نکرده‌ای.</p> : (
            <ul className="space-y-3">
              {offers.map((offer) => (
                <li key={offer.id} className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-border p-3">
                  <div>
                    <p className="font-semibold">{offer.item.title}</p>
                    <p className="text-sm text-muted-foreground">
                      پیشنهاد {formatToman(offer.amount)} از {formatToman(offer.item.price)} · {offer.buyer.name ?? offer.buyer.phone}
                    </p>
                  </div>
                  <Badge variant={offer.status === "PENDING" ? "warning" : offer.status === "ACCEPTED" ? "success" : "secondary"}>{offerLabels[offer.status]}</Badge>
                  {offer.status === "PENDING" && (
                    <div className="flex gap-2">
                      <Button size="sm" variant="brand" loading={busy === offer.id} onClick={() => decide(offer, "ACCEPT")}>پذیرش</Button>
                      <Button size="sm" variant="outline" disabled={busy === offer.id} onClick={() => decide(offer, "DECLINE")}>رد</Button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-xl font-semibold">فروش‌های من</h2>
            <LinkButton href="/orders" variant="ghost" size="sm">مدیریت سفارش‌ها</LinkButton>
          </div>
          {!orders.length ? <p className="text-sm text-muted-foreground">هنوز سفارشی ثبت نشده است.</p> : (
            <ul className="space-y-2">
              {orders.slice(0, 6).map((order) => (
                <li key={order.id} className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border p-3">
                  <div>
                    <LinkButton href={`/orders/${order.id}`} variant="ghost" size="sm" className="px-0">{order.item.title}</LinkButton>
                    <p className="text-sm text-muted-foreground">{order.buyer.name ?? order.buyer.phone} · {formatToman(order.buyerTotal)}</p>
                  </div>
                  <Badge variant={order.status === "HELD" ? "brand" : order.status === "RELEASED" ? "success" : order.status === "REFUNDED" ? "secondary" : "warning"}>{orderStatusLabels[order.status]}</Badge>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-4 p-5">
          <h2 className="text-xl font-semibold">آگهی‌های من</h2>
          {items && !items.length && <EmptyState title="هنوز آگهی نداری" description="اولین آیتم وینتیج یا استریت‌ویر را ثبت کن." action={<LinkButton href="/seller/new" variant="brand">ثبت آگهی</LinkButton>} />}
          {items && items.length > 0 && (
            <div className="overflow-hidden rounded-overlay border-line border-border">
              {items.map((item) => (
                <article key={item.id} className="grid gap-3 border-b border-border p-4 last:border-b-0 md:grid-cols-[1fr_auto_auto] md:items-center">
                  <div>
                    <LinkButton href={`/items/${item.id}`} variant="ghost" size="sm">{item.title}</LinkButton>
                    <p className="mt-1 text-sm text-muted-foreground">{formatToman(item.price)} · {faNumber(item.views)} بازدید · {faNumber(item.contacts)} تماس</p>
                  </div>
                  <Badge variant={item.status === "ACTIVE" ? "success" : item.status === "RESERVED" ? "warning" : item.status === "SOLD" ? "secondary" : "destructive"}>{statusLabels[item.status]}</Badge>
                </article>
              ))}
            </div>
          )}
        </CardContent>
      </Card>
    </AppShell>
  );
}

function Metric({ title, value }: { title: string; value: string }) {
  return <Card><CardContent className="p-5"><p className="text-sm text-muted-foreground">{title}</p><p className="mt-2 text-2xl font-display">{value}</p></CardContent></Card>;
}
