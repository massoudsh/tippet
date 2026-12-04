import { ImageGallery } from "@/components/items/image-gallery";
import { notFound } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { ItemActions } from "@/components/items/item-actions";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader } from "@/components/ui/card";
import { LinkButton } from "@/components/ui/button";
import { getItemById } from "@/lib/items";
import { getSessionUser } from "@/lib/auth";
import { OfferBox } from "@/components/items/offer-box";
import { listSellerReviews, sellerReputation } from "@/lib/reviewService";
import { prisma } from "@/lib/prisma";
import { fa, formatToman } from "@/lib/utils";

import { conditionLabels, availabilityLabels } from "@/lib/product-labels";

export const dynamic = "force-dynamic";

export default async function ItemPage({ params }: { params: { id: string } }) {
  const item = await getItemById(params.id);
  if (!item) notFound();
  const viewer = await getSessionUser();
  const canOffer = Boolean(viewer) && viewer!.id !== item.sellerId && item.status === "ACTIVE";

  const [reputation, reviews, acceptedOffer] = await Promise.all([
    sellerReputation(item.sellerId),
    listSellerReviews(item.sellerId, 3),
    viewer
      ? prisma.offer.findFirst({
          where: { itemId: item.id, buyerId: viewer.id, status: "ACCEPTED" },
          orderBy: { createdAt: "desc" },
          select: { id: true, amount: true },
        })
      : null,
  ]);

  return (
    <AppShell active="feed" className="space-y-6">
      <div className="flex items-center justify-between gap-3">
        <LinkButton href="/feed" variant="ghost" size="sm">
          بازگشت به فید
        </LinkButton>
        <LinkButton href="/search" variant="outline" size="sm">
          جست‌وجوی مشابه
        </LinkButton>
      </div>

      <section className="grid gap-6 lg:grid-cols-[0.95fr_1.05fr]">
        <ImageGallery images={item.images} title={item.title} />

        <Card>
          <CardHeader className="space-y-4">
            <Badge variant="soft">{item.city} · {availabilityLabels[item.status]}</Badge>
            <h1 className="text-3xl font-display leading-tight sm:text-4xl">{item.title}</h1>
            <p className="text-2xl font-display text-brand">{formatToman(item.price)}</p>
            <p className="leading-8 text-muted-foreground">{item.description}</p>
          </CardHeader>
          <CardContent className="space-y-5">
            <div className="grid gap-3 sm:grid-cols-2">
              <Info title="دسته" value={item.category.name} />
              <Info title="سایز" value={item.size ?? "ثبت نشده"} />
              <Info title="رنگ" value={item.color ?? "ثبت نشده"} />
              <Info title="وضعیت" value={conditionLabels[item.condition]} />
              <Info title="برند" value={item.brand ?? "ثبت نشده"} />
              <Info title="جنس" value={item.material ?? "ثبت نشده"} />
            </div>

            <div className="rounded-overlay border-line border-border bg-secondary/50 p-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold">فروشنده</h2>
                <div className="flex flex-wrap gap-1">
                  {reputation.phoneVerified && <Badge variant="success">تأییدشده با پیامک</Badge>}
                  <Badge variant="soft">{fa(reputation.completedSales)} فروش تکمیل‌شده</Badge>
                </div>
              </div>
              <p className="mt-2 text-sm text-muted-foreground">
                {item.seller.name ?? "فروشنده تیپت"} · {item.seller.city ?? item.city}
              </p>
              <p className="mt-2 text-sm">
                {reputation.average === null ? "هنوز نظری ثبت نشده" : <><strong>{fa(reputation.average)}</strong> از ۵ بر پایهٔ {fa(reputation.count)} نظر تأییدشده</>}
              </p>
              {reviews.length > 0 && (
                <ul className="mt-3 space-y-2">
                  {reviews.map((review) => (
                    <li key={review.id} className="rounded-control border border-border bg-background/70 p-3 text-sm">
                      <p className="font-semibold">{fa(review.rating)} از ۵ · {review.author.name ?? "خریدار تیپت"}</p>
                      {review.body && <p className="mt-1 leading-6 text-muted-foreground">{review.body}</p>}
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <p className="text-sm text-muted-foreground">مشخصات توسط فروشنده ثبت شده‌اند؛ تأیید اصالت یا تضمین اندازه نیستند. پرداخت امن و ارسال از همین صفحه انجام می‌شود.</p>

            {acceptedOffer && item.status === "ACTIVE" && (
              <div className="rounded-overlay border border-primary/40 bg-accent/40 p-4">
                <p className="font-semibold">پیشنهاد تو پذیرفته شده</p>
                <p className="mt-1 text-sm text-muted-foreground">مبلغ {formatToman(acceptedOffer.amount)} · برای نهایی‌کردن، پرداخت امن را کامل کن.</p>
                <LinkButton href={`/checkout?itemId=${item.id}&offerId=${acceptedOffer.id}`} variant="brand" size="sm" className="mt-3">
                  پرداخت پیشنهاد پذیرفته‌شده
                </LinkButton>
              </div>
            )}

            <OfferBox itemId={item.id} sellerId={item.sellerId} listPrice={item.price} canOffer={canOffer} />
            <ItemActions itemId={item.id} whatsappUrl={item.seller.whatsappUrl} telegramUrl={item.seller.telegramUrl} available={item.status === "ACTIVE"} showPhase2Links />
          </CardContent>
        </Card>
      </section>
    </AppShell>
  );
}

function Info({ title, value }: { title: string; value: string }) {
  return (
    <div className="rounded-control border-line border-border bg-field p-4">
      <p className="text-xs text-muted-foreground">{title}</p>
      <bdi className="mt-1 block break-words font-semibold">{value}</bdi>
    </div>
  );
}
