import { notFound, redirect } from "next/navigation";
import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { Alert } from "@/components/ui/alert";
import { LinkButton } from "@/components/ui/button";
import { getSessionUser } from "@/lib/auth";
import { parsePlatformFeeRate } from "@/lib/escrow";
import { isPaymentConfigured, resolveGatewayName } from "@/lib/payments";
import { prisma } from "@/lib/prisma";
import { CheckoutFlow } from "./checkout-flow";

export const dynamic = "force-dynamic";

export default async function CheckoutPage({ searchParams }: { searchParams: { itemId?: string; offerId?: string } }) {
  const user = await getSessionUser();
  const query = new URLSearchParams();
  if (searchParams.itemId) query.set("itemId", searchParams.itemId);
  if (searchParams.offerId) query.set("offerId", searchParams.offerId);
  if (!user) redirect(`/auth?next=${encodeURIComponent(`/checkout?${query.toString()}`)}`);

  if (!searchParams.itemId) {
    return (
      <AppShell className="space-y-6">
        <PageHeader title="پرداخت امن" description="برای شروع، یک آگهی را انتخاب کن یا سفارش‌های بازت را ببین." />
        <Alert variant="info" title="سفارشی برای پرداخت انتخاب نشده">
          از صفحهٔ آگهی روی «خرید امن» بزن یا سفارش‌های قبلی‌ات را باز کن.
        </Alert>
        <div className="flex gap-2">
          <LinkButton href="/feed" variant="brand">رفتن به فید</LinkButton>
          <LinkButton href="/orders" variant="outline">سفارش‌های من</LinkButton>
        </div>
      </AppShell>
    );
  }

  const item = await prisma.item.findUnique({
    where: { id: searchParams.itemId },
    include: {
      seller: { select: { name: true } },
      images: { take: 1, orderBy: { order: "asc" }, select: { url: true } },
    },
  });
  if (!item) notFound();

  if (item.sellerId === user.id) {
    return (
      <AppShell className="space-y-6">
        <PageHeader title="پرداخت امن" description="کالای خودت را نمی‌توانی بخری." />
        <LinkButton href={`/items/${item.id}`} variant="outline">بازگشت به آگهی</LinkButton>
      </AppShell>
    );
  }

  if (item.status !== "ACTIVE") {
    return (
      <AppShell className="space-y-6">
        <PageHeader title="پرداخت امن" description="این کالا دیگر برای خرید فعال نیست." />
        <Alert variant="warning">{item.title} در وضعیت {item.status} است و سفارش جدید نمی‌پذیرد.</Alert>
        <LinkButton href="/feed" variant="brand">دیدن آگهی‌های فعال</LinkButton>
      </AppShell>
    );
  }

  const offer = searchParams.offerId
    ? await prisma.offer.findFirst({
        where: { id: searchParams.offerId, buyerId: user.id, itemId: item.id, status: "ACCEPTED" },
        select: { id: true, amount: true },
      })
    : null;

  const gateway = resolveGatewayName();

  return (
    <AppShell className="space-y-6">
      <PageHeader eyebrow="پرداخت امن" title="مبلغ تا تأیید تحویل نزد تیپت می‌ماند" description="خریدار پرداخت می‌کند؛ بعد از تأیید دریافت کالا، وجه برای فروشنده آزاد می‌شود." />
      <CheckoutFlow
        item={{ id: item.id, title: item.title, price: item.price, sellerName: item.seller.name ?? "فروشنده تیپت", imageUrl: item.images[0]?.url ?? null }}
        offer={offer}
        feeRate={parsePlatformFeeRate(process.env.PLATFORM_FEE_RATE)}
        gateway={gateway}
        gatewayConfigured={isPaymentConfigured(gateway)}
      />
    </AppShell>
  );
}
