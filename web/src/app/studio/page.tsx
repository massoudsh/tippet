import type { Metadata } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { LinkButton } from "@/components/ui/button";
import { SecondhandStudio } from "./studio";

export const metadata: Metadata = {
  title: "استودیوی دست‌دوم تیپت",
  description: "پنج تجربهٔ تعاملی با داده‌های نمونه؛ از ساخت ست تا مقایسهٔ اندازه و قیمت.",
};

export default function StudioPage() {
  return (
    <AppShell className="space-y-5">
      <header className="space-y-4 rounded-surface border border-border surface-glass p-6 sm:p-10">
        <Badge variant="brand">دموی تعاملی · داده‌های ساختگی</Badge>
        <h1 className="text-3xl font-display sm:text-5xl">استودیوی دست‌دوم تیپت</h1>
        <p className="max-w-2xl leading-8 text-muted-foreground">
          از یک دراپ محله‌ای شروع کن، ست را با بودجه‌ات جور کن و قبل از انتخاب، اندازه، رد استفاده و قیمت هر تکه را مقایسه کن.
        </p>
        <p className="text-sm leading-7 text-muted-foreground">همهٔ آگهی‌ها و فروش‌ها فرضی‌اند. بدون ورود، پرداخت و تغییر در بازار واقعی؛ با بارگذاری دوباره، دمو از نو شروع می‌شود.</p>
        <LinkButton href="#studio-drops" variant="secondary">انتخاب دراپ</LinkButton>
      </header>
      <SecondhandStudio />
    </AppShell>
  );
}
