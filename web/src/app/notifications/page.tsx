"use client";

import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { Button, LinkButton } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";

type Notification = { id: string; type: string; title: string; body: string | null; itemId: string | null; orderId: string | null; threadId: string | null; readAt: string | null; createdAt: string };

export default function NotificationsPage() {
  const [items, setItems] = useState<Notification[] | null>(null);
  const [error, setError] = useState("");

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/notifications");
      if (response.status === 401) return setError("برای دیدن اعلان‌ها وارد شو.");
      if (!response.ok) return setError("بارگذاری اعلان‌ها ناموفق بود.");
      const payload = await response.json();
      setItems(payload.items);
    })();
  }, []);

  async function markRead() {
    await fetch("/api/notifications", { method: "PATCH" });
    setItems((current) => current?.map((item) => ({ ...item, readAt: item.readAt ?? new Date().toISOString() })) ?? null);
  }

  return (
    <AppShell active="profile" className="space-y-6">
      <PageHeader title="اعلان‌ها" description="آگهی‌های فروشنده‌های دنبال‌شده، پاسخ پیشنهادها و هشدار جست‌وجوهای ذخیره‌شده." actions={items?.length ? <Button variant="outline" onClick={markRead}>همه خوانده شد</Button> : undefined} />
      {error && <Alert variant="destructive">{error}<div className="mt-2"><LinkButton href="/auth?next=/notifications" size="sm">ورود</LinkButton></div></Alert>}
      {!items && !error && <p role="status">در حال بارگذاری…</p>}
      {items && !items.length && <EmptyState title="اعلانی نداری" description="با دنبال‌کردن فروشنده یا ذخیرهٔ جست‌وجو، خبرهای تازه اینجا می‌آید." action={<LinkButton href="/feed">رفتن به فید</LinkButton>} />}
      <ul className="space-y-3">
        {items?.map((item) => (
          <li key={item.id} className={`rounded-surface border p-4 ${item.readAt ? "border-border" : "border-primary/50 bg-secondary/40"}`}>
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-semibold">{item.title}</h2>
              {!item.readAt && <span className="text-xs font-bold text-primary">جدید</span>}
            </div>
            {item.body && <p className="mt-1 text-sm text-muted-foreground">{item.body}</p>}
            <div className="mt-2 flex flex-wrap gap-2">
              {item.itemId && <LinkButton href={`/items/${item.itemId}`} variant="ghost" size="sm">مشاهدهٔ کالا</LinkButton>}
              {item.orderId && <LinkButton href={`/orders/${item.orderId}`} variant="ghost" size="sm">مشاهدهٔ سفارش</LinkButton>}
              {item.threadId && <LinkButton href={`/chat?thread=${item.threadId}`} variant="ghost" size="sm">پاسخ در گفت‌وگو</LinkButton>}
            </div>
          </li>
        ))}
      </ul>
    </AppShell>
  );
}
