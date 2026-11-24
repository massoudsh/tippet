"use client";

import { useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button, LinkButton } from "@/components/ui/button";
import { faNumber } from "@/lib/utils";
import { formatToman } from "@/lib/utils";

type SavedSearch = {
  id: string;
  label: string;
  query: string | null;
  city: string | null;
  category: string | null;
  size: string | null;
  maxPrice: number | null;
  newCount: number;
};

type Filters = { q?: string; city?: string; category?: string; size?: string; maxPrice?: string };

export function SavedSearches({ initial, current }: { initial: SavedSearch[]; current: Filters }) {
  const [searches, setSearches] = useState(initial);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const hasFilters = Boolean(current.q || current.city || current.category || current.size || current.maxPrice);

  const hrefFor = (search: SavedSearch) => {
    const params = new URLSearchParams();
    if (search.query) params.set("q", search.query);
    if (search.city) params.set("city", search.city);
    if (search.category) params.set("category", search.category);
    if (search.size) params.set("size", search.size);
    if (search.maxPrice) params.set("maxPrice", String(search.maxPrice));
    return `/search?${params}`;
  };

  async function save() {
    if (!hasFilters) return;
    setError(""); setNotice("");
    const response = await fetch("/api/saved-searches", {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ label: current.q || current.category || "جست‌وجوی من", ...current, maxPrice: current.maxPrice || undefined }),
    });
    const payload = await response.json();
    if (response.status === 401) return setError("برای ذخیرهٔ جست‌وجو ابتدا وارد شو.");
    if (!response.ok) return setError(payload.error || "ذخیرهٔ جست‌وجو ناموفق بود.");
    const refreshed = await fetch("/api/saved-searches").then((r) => r.json());
    setSearches(refreshed.searches);
    setNotice("جست‌وجو ذخیره شد؛ تعداد آگهی‌های جدید کنار آن نمایش داده می‌شود.");
  }

  async function remove(id: string) {
    const response = await fetch(`/api/saved-searches/${id}`, { method: "DELETE" });
    if (response.ok) setSearches(searches.filter((search) => search.id !== id));
  }

  return (
    <section aria-label="جست‌وجوهای ذخیره‌شده" className="space-y-3 rounded-surface border border-border bg-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold">جست‌وجوهای ذخیره‌شده</h2>
        <Button size="sm" variant="outline" disabled={!hasFilters} onClick={save}>ذخیرهٔ این جست‌وجو</Button>
      </div>
      {!hasFilters && <p className="text-sm text-muted-foreground">ابتدا یک فیلتر اعمال کن تا دکمهٔ ذخیره فعال شود.</p>}
      {error && <Alert variant="destructive">{error}</Alert>}
      {notice && <Alert variant="success">{notice}</Alert>}
      {!searches.length ? <p className="text-sm text-muted-foreground">هنوز جست‌وجویی ذخیره نکرده‌ای.</p> : (
        <ul className="space-y-2">
          {searches.map((search) => (
            <li key={search.id} className="flex flex-wrap items-center justify-between gap-2 rounded-control border border-border p-2">
              <LinkButton href={hrefFor(search)} variant="ghost" size="sm">{search.label}</LinkButton>
              <span className="text-sm text-muted-foreground">
                {search.newCount > 0 ? <strong className="text-success">+{faNumber(search.newCount)} جدید</strong> : "بدون آگهی جدید"}
                {search.maxPrice ? ` · تا ${formatToman(search.maxPrice)}` : ""}
                {search.size ? ` · سایز ${search.size}` : ""}
              </span>
              <Button size="sm" variant="ghost" aria-label={`حذف جست‌وجوی ${search.label}`} onClick={() => remove(search.id)}>حذف</Button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
