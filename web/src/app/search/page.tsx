import { conditionLabels } from "@/lib/product-labels";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ItemCard } from "@/components/items/item-card";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { Field, Input } from "@/components/ui/input";
import { faNumber } from "@/lib/utils";
import { listItems, itemSearchSchema } from "@/lib/items";
import { getSessionUser } from "@/lib/auth";
import { listSavedSearches } from "@/lib/social";
import { SavedSearches } from "@/components/items/saved-searches";

export default async function SearchPage({
  searchParams,
}: {
  searchParams: Record<string, string | string[] | undefined>;
}) {
  const raw = Object.fromEntries(
    Object.entries(searchParams).map(([key, value]) => [key, Array.isArray(value) ? value[0] : value]),
  );
  const parsed = itemSearchSchema.safeParse(raw);
  const filters = parsed.success ? parsed.data : itemSearchSchema.parse({});
  const items = parsed.success ? await listItems(filters) : [];
  const user = await getSessionUser();
  const savedSearches = user ? await listSavedSearches(user.id) : [];
  const hasFilters = Boolean(filters.q || filters.city || filters.category || filters.size || filters.minPrice || filters.maxPrice);

  return (
    <AppShell active="search" className="space-y-6">
      <PageHeader
        eyebrow="جست‌وجو و فیلتر"
        title="آگهی‌های فعال را پیدا کن"
        description="عبارت، شهر، دسته، سایز و محدودهٔ قیمت را تنظیم کن تا نتایج دقیق‌تری ببینی."
      />

      <Card>
        <CardContent className="p-5 sm:p-6">
          <form action="/search" className="space-y-4" method="get">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <Field label="عبارت جست‌وجو" htmlFor="q">
                <Input id="q" name="q" defaultValue={raw.q ?? ""} placeholder="مثلاً کت جین" />
              </Field>
              <Field label="شهر" htmlFor="city">
                <Input id="city" name="city" defaultValue={raw.city ?? ""} placeholder="تهران" />
              </Field>
              <Field label="دسته" htmlFor="category">
                <Input id="category" name="category" defaultValue={raw.category ?? ""} placeholder="کت" />
              </Field>
              <Field label="سایز" htmlFor="size">
                <Input id="size" name="size" defaultValue={raw.size ?? ""} placeholder="مثلاً M" />
              </Field>
              <Field label="حداقل قیمت (تومان)" htmlFor="minPrice">
                <Input id="minPrice" name="minPrice" type="number" min={0} dir="ltr" inputMode="numeric" defaultValue={raw.minPrice ?? ""} />
              </Field>
              <Field label="حداکثر قیمت (تومان)" htmlFor="maxPrice">
                <Input
                  id="maxPrice"
                  name="maxPrice"
                  type="number"
                  min={1}
                  dir="ltr"
                  inputMode="numeric"
                  defaultValue={raw.maxPrice ?? ""}
                  placeholder="2000000"
                />
              </Field>
            </div>
            <div className="flex flex-col gap-2 sm:flex-row">
              <Button type="submit" variant="brand">
                اعمال فیلتر
              </Button>
              <LinkButton href="/search" variant="outline">
                پاک کردن فیلترها
              </LinkButton>
            </div>
          </form>
        </CardContent>
      </Card>

      {user && <SavedSearches initial={savedSearches.map((search) => ({ id: search.id, label: search.label, query: search.query, city: search.city, category: search.category, size: search.size, maxPrice: search.maxPrice, newCount: search.newCount }))} current={{ q: raw.q, city: raw.city, category: raw.category, size: raw.size, maxPrice: raw.maxPrice }} />}
      <nav aria-label="فیلترهای فعال" className="flex flex-wrap gap-2">
        {Object.entries({ q: "عبارت", city: "شهر", category: "دسته", size: "سایز", minPrice: "حداقل قیمت", maxPrice: "حداکثر قیمت" }).filter(([key]) => raw[key]).map(([key, label]) => {
          const next = new URLSearchParams(Object.entries(raw).filter(([name, value]) => name !== key && value !== undefined) as [string, string][]);
          return <LinkButton key={key} href={`/search?${next}`} variant="outline" size="sm" aria-label={`حذف فیلتر ${label}`}>{label}: <bdi>{raw[key]}</bdi> ×</LinkButton>;
        })}
      </nav>
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          {items.length === 0
            ? "نتیجه‌ای پیدا نشد"
            : `${faNumber(items.length)} آگهی پیدا شد`}
        </p>
        <LinkButton href="/feed" variant="ghost" size="sm">
          بازگشت به فید
        </LinkButton>
      </div>

      {!parsed.success ? (
        <p role="alert" className="rounded-surface border border-destructive p-4">
          فیلترها معتبر نیستند. قیمت‌ها را بررسی کن یا <a href="/search" className="underline">فیلترها را پاک کن</a>.
        </p>
      ) : items.length === 0 ? (
        <EmptyState
          title={hasFilters ? "آگهی مطابق فیلترها پیدا نشد" : "هنوز آگهی برای جست‌وجو نیست"}
          description={
            hasFilters
              ? "فیلترها را ساده‌تر کن یا سقف قیمت را بالاتر ببر."
              : "با ثبت آگهی، نتایج جست‌وجو پر می‌شوند."
          }
          action={
            hasFilters ? (
              <LinkButton href="/search" variant="outline">
                حذف فیلترها
              </LinkButton>
            ) : (
              <LinkButton href="/seller/new" variant="brand">
                ثبت آگهی
              </LinkButton>
            )
          }
        />
      ) : (
        <div className="grid gap-4 sm:grid-cols-2">
          {items.map((item) => (
            <ItemCard
              key={item.id}
              href={`/items/${item.id}`}
              title={item.title}
              meta={`${item.category.name} · ${item.size ?? "سایز ثبت نشده"} · ${conditionLabels[item.condition]}`}
              price={item.price}
              imageUrl={item.images[0]?.url}
            />
          ))}
        </div>
      )}
    </AppShell>
  );
}
