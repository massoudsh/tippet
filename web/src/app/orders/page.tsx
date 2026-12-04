import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { OrdersBoard } from "./orders-board";

export const dynamic = "force-dynamic";

export default function OrdersPage({ searchParams }: { searchParams: { payment?: string } }) {
  return (
    <AppShell className="space-y-6">
      <PageHeader
        eyebrow="معاملهٔ امن"
        title="سفارش‌های من"
        description="پرداخت نزد تیپت می‌ماند و بعد از تأیید تحویل برای فروشنده آزاد می‌شود."
      />
      <OrdersBoard paymentNotice={searchParams.payment} />
    </AppShell>
  );
}
