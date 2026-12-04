import { AppShell } from "@/components/layout/app-shell";
import { PageHeader } from "@/components/layout/page-header";
import { ChatBoard } from "./chat-board";

export const dynamic = "force-dynamic";

export default function ChatPage({ searchParams }: { searchParams: { thread?: string; itemId?: string } }) {
  return (
    <AppShell className="space-y-6">
      <PageHeader
        eyebrow="گفت‌وگوی خریدار و فروشنده"
        title="پیام‌ها داخل تیپت"
        description="برای هماهنگی اندازه، ارسال و تحویل؛ بدون نیاز به ترک اپلیکیشن."
      />
      <ChatBoard initialThread={searchParams.thread} initialItem={searchParams.itemId} />
    </AppShell>
  );
}
