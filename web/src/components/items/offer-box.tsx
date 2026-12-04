"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, LinkButton } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";
import { faNumber, formatToman } from "@/lib/utils";

export function OfferBox({ itemId, sellerId, listPrice, canOffer }: { itemId: string; sellerId: string; listPrice: number; canOffer: boolean }) {
  const [amount, setAmount] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const [following, setFollowing] = useState<boolean | null>(null);
  const minimum = Math.ceil(listPrice / 2);

  async function submit() {
    setError(""); setMessage(""); setLoading(true);
    try {
      const response = await fetch("/api/offers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ itemId, amount: Number(amount) }),
      });
      const payload = await response.json();
      if (response.status === 401) return setError("برای ارسال پیشنهاد ابتدا وارد شو.");
      if (!response.ok) throw new Error(payload.error || "ارسال پیشنهاد ناموفق بود.");
      setMessage(`پیشنهاد ${formatToman(Number(amount))} ثبت شد؛ فروشنده ۴۸ ساعت فرصت پاسخ دارد.`);
      setAmount("");
    } catch (err) {
      setError(err instanceof Error ? err.message : "ارسال پیشنهاد ناموفق بود.");
    } finally {
      setLoading(false);
    }
  }

  async function follow() {
    setError("");
    const response = await fetch("/api/follow", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ sellerId }) });
    const payload = await response.json();
    if (response.status === 401) return setError("برای دنبال‌کردن فروشنده وارد شو.");
    if (!response.ok) return setError(payload.error || "دنبال‌کردن ناموفق بود.");
    setFollowing(payload.following);
  }

  return (
    <section aria-label="پیشنهاد قیمت" className="space-y-3 rounded-overlay border border-border bg-secondary/40 p-4">
      <h2 className="font-semibold">پیشنهاد قیمت خصوصی</h2>
      <p className="text-sm text-muted-foreground">حداقل پیشنهاد {formatToman(minimum)} است و بقیه فقط به این فروشنده نمایش داده می‌شود. بعد از پذیرش پیشنهاد، پرداخت امن از همین صفحه فعال می‌شود.</p>
      {canOffer && (
        <div className="flex flex-wrap items-end gap-2">
          <Field label="مبلغ پیشنهاد (تومان)" htmlFor="offer-amount">
            <Input id="offer-amount" type="number" dir="ltr" inputMode="numeric" min={minimum} max={listPrice - 1} value={amount} onChange={(e) => setAmount(e.target.value)} />
          </Field>
          <Button variant="brand" loading={loading} disabled={!amount} onClick={submit}>ارسال پیشنهاد</Button>
        </div>
      )}
      <div className="flex flex-wrap gap-2">
        <Button variant="outline" onClick={follow}>{following === null ? "دنبال‌کردن فروشنده" : following ? "دنبال می‌کنی — لغو" : "دنبال‌کردن فروشنده"}</Button>
        <LinkButton href="/notifications" variant="ghost" size="sm">اعلان‌ها</LinkButton>
      </div>
      {following !== null && <p role="status" className="text-sm">{following ? `از این به بعد آگهی‌های جدید این فروشنده در اعلان‌ها نمایش داده می‌شود.` : "دنبال‌کردن لغو شد."}</p>}
      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="destructive">{error}</Alert>}
      {!canOffer && <p className="text-sm text-muted-foreground">این آگهی فعال نیست و پیشنهاد نمی‌پذیرد.</p>}
      <p className="text-xs text-muted-foreground">{faNumber(listPrice)} تومان قیمت اصلی</p>
    </section>
  );
}
