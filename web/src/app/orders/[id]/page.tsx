import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { OrderDetail } from "./order-detail";

export const dynamic = "force-dynamic";

export default function OrderPage({ params, searchParams }: { params: { id: string }; searchParams: { payment?: string } }) {
  return (
    <AppShell className="space-y-6">
      <PageHeader eyebrow="سفارش" title="جزئیات معاملهٔ امن" description="وضعیت پرداخت، ارسال و آزادسازی وجه در یک نگاه." />
      <OrderDetail id={params.id} paymentNotice={searchParams.payment} />
    </AppShell>
  );
}
