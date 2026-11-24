"use client";

import { useState } from "react";
import { ItemCard } from "./item-card";
import { Button } from "@/components/ui/button";
import { formatToman } from "@/lib/utils";

type OutfitItem = { id: string; title: string; price: number; imageUrl: string | null; meta: string; sellerId: string };
type Bundle = { subtotal: number; discountAmount: number; total: number; count: number };
export function OutfitBoard({ items }: { items: OutfitItem[] }) {
  const [selected, setSelected] = useState<string[]>([]);
  const chosen = items.filter((item) => selected.includes(item.id));
  const [bundle, setBundle] = useState<Bundle | null>(null);
  const [bundleError, setBundleError] = useState("");
  const [loading, setLoading] = useState(false);
  const singleSeller = new Set(chosen.map((item) => item.sellerId)).size <= 1;

  async function priceBundle() {
    setLoading(true); setBundle(null); setBundleError("");
    try {
      const response = await fetch("/api/bundles", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemIds: selected }) });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "محاسبهٔ ست ناموفق بود.");
      setBundle(payload.bundle);
    } catch (error) {
      setBundleError(error instanceof Error ? error.message : "محاسبهٔ ست ناموفق بود.");
    } finally { setLoading(false); }
  }
  return <div className="space-y-6">
    <section aria-label="ست انتخابی" className="space-y-4 rounded-surface border border-border bg-card p-5">
      <h2 className="text-xl font-semibold">ست ساخته‌شده توسط شما</h2>
      <p role="status">{selected.length ? `جمع قیمت کالاها: ${formatToman(chosen.reduce((sum, item) => sum + item.price, 0))}` : "برای شروع، کالاها را از فهرست پایین اضافه کن."}</p>
      <p className="text-sm text-muted-foreground">این ست پیشنهاد AI نیست؛ هماهنگی و اندازه تضمین نمی‌شود. تخفیف ست فقط وقتی اعمال می‌شود که همهٔ کالاها از یک فروشنده باشند. پرداخت، ذخیره و اشتراک ست با لینک هنوز فعال نیست.</p>
      <div className="flex flex-wrap items-center gap-2">
        <Button disabled={!chosen.length || !singleSeller} loading={loading} onClick={priceBundle}>محاسبهٔ قیمت ست</Button>
        {!singleSeller && <span className="text-sm text-destructive">برای تخفیف ست، کالاها باید از یک فروشنده باشند.</span>}
        {bundle && <span role="status" className="text-sm">جمع {formatToman(bundle.subtotal)} · تخفیف {formatToman(bundle.discountAmount)} · مبلغ نهایی {formatToman(bundle.total)}</span>}
      </div>
      {bundleError && <p role="alert" className="text-sm text-destructive">{bundleError}</p>}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{chosen.map((item) => <div key={item.id} className="space-y-2"><ItemCard {...item} href={`/items/${item.id}`} /><Button variant="outline" onClick={() => setSelected(selected.filter((id) => id !== item.id))} aria-label={`حذف ${item.title} از ست`}>حذف از ست</Button></div>)}</div>
    </section>
    <h2 className="text-xl font-semibold">آگهی‌های فعال</h2>
    {!items.length && <p>آگهی فعالی برای ساخت ست وجود ندارد.</p>}
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{items.filter((item) => !selected.includes(item.id)).map((item) => <div key={item.id} className="space-y-2"><ItemCard {...item} href={`/items/${item.id}`} /><Button onClick={() => setSelected([...selected, item.id])} aria-label={`افزودن ${item.title} به ست`}>افزودن به ست</Button></div>)}</div>
  </div>;
}
