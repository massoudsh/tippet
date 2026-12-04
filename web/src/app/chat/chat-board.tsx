"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button, LinkButton } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { fa, formatToman } from "@/lib/utils";

type Thread = {
  id: string;
  role: "buyer" | "seller";
  item: { id: string; title: string; price: number };
  counterpart: { id: string; name: string | null; phone: string };
  lastMessage: { body: string; createdAt: string; senderId: string } | null;
  unread: number;
  updatedAt: string;
};
type Message = { id: string; senderId: string; body: string; createdAt: string; sender: { id: string; name: string | null } };

export function ChatBoard({ initialThread, initialItem }: { initialThread?: string; initialItem?: string }) {
  const [threads, setThreads] = useState<Thread[] | null>(null);
  const [selected, setSelected] = useState<string | null>(initialThread ?? null);
  const [messages, setMessages] = useState<Message[] | null>(null);
  const [viewerId, setViewerId] = useState("");
  const [body, setBody] = useState("");
  const [error, setError] = useState("");
  const [authError, setAuthError] = useState(false);
  const [sending, setSending] = useState(false);
  const opened = useRef(false);

  const loadThreads = useCallback(async () => {
    const response = await fetch("/api/chat/threads");
    if (response.status === 401) return setAuthError(true);
    if (!response.ok) return setError("بارگذاری گفت‌وگوها ناموفق بود.");
    setThreads((await response.json()).threads);
  }, []);

  const loadMessages = useCallback(async (threadId: string) => {
    const response = await fetch(`/api/chat/threads/${threadId}`);
    const payload = await response.json().catch(() => ({}));
    if (!response.ok) return setError(payload.error || "بارگذاری پیام‌ها ناموفق بود.");
    setMessages(payload.messages); setViewerId(payload.viewerId);
  }, []);

  useEffect(() => { void loadThreads(); }, [loadThreads]);

  useEffect(() => {
    if (!initialItem || initialThread || opened.current) return;
    opened.current = true;
    void (async () => {
      const response = await fetch("/api/chat/threads", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ itemId: initialItem }) });
      const payload = await response.json().catch(() => ({}));
      if (!response.ok) return setError(payload.error || "باز کردن گفت‌وگو ناموفق بود.");
      setSelected(payload.thread.id);
      await loadThreads();
    })();
  }, [initialItem, initialThread, loadThreads]);

  useEffect(() => {
    if (!selected) return;
    setMessages(null);
    void loadMessages(selected);
    const timer = window.setInterval(() => { void loadMessages(selected); }, 10000);
    return () => window.clearInterval(timer);
  }, [selected, loadMessages]);

  async function send() {
    if (!selected || !body.trim()) return;
    setSending(true); setError("");
    const response = await fetch(`/api/chat/threads/${selected}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ body }) });
    const payload = await response.json().catch(() => ({}));
    setSending(false);
    if (!response.ok) return setError(payload.error || "ارسال پیام ناموفق بود.");
    setBody("");
    await loadMessages(selected);
    await loadThreads();
  }

  const active = threads?.find((thread) => thread.id === selected) ?? null;

  return (
    <div className="grid gap-4 lg:grid-cols-[0.85fr_1.15fr]">
      <Card>
        <CardContent className="space-y-3 p-4">
          <h2 className="text-lg font-semibold">گفت‌وگوها</h2>
          {authError && <EmptyState title="برای پیام‌دادن وارد شو" description="گفت‌وگوی خریدار و فروشنده فقط برای دو طرف نمایش داده می‌شود." action={<LinkButton href="/auth?next=/chat" variant="brand">ورود با موبایل</LinkButton>} />}
          {!threads && !authError && <p role="status">در حال بارگذاری…</p>}
          {threads && !threads.length && <p className="text-sm text-muted-foreground">هنوز گفت‌وگویی نداری. از صفحهٔ آگهی «پیام به فروشنده» را بزن.</p>}
          <ul className="space-y-2">
            {threads?.map((thread) => (
              <li key={thread.id}>
                <button type="button" onClick={() => setSelected(thread.id)} className={`w-full rounded-control border p-3 text-right transition ${selected === thread.id ? "border-primary bg-accent/50" : "border-border hover:bg-accent/30"}`}>
                  <div className="flex items-center justify-between gap-2">
                    <span className="truncate font-semibold">{thread.item.title}</span>
                    {thread.unread > 0 && <Badge variant="brand">{fa(thread.unread)} جدید</Badge>}
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{thread.counterpart.name ?? "کاربر تیپت"} · {formatToman(thread.item.price)}</p>
                  {thread.lastMessage && <p className="mt-1 truncate text-xs text-muted-foreground">{thread.lastMessage.body}</p>}
                </button>
              </li>
            ))}
          </ul>
        </CardContent>
      </Card>

      <Card>
        <CardContent className="space-y-3 p-4">
          {!active && <p className="text-sm text-muted-foreground">یک گفت‌وگو را انتخاب کن.</p>}
          {active && (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
                <div>
                  <LinkButton href={`/items/${active.item.id}`} variant="ghost" size="sm" className="px-0">{active.item.title}</LinkButton>
                  <p className="text-xs text-muted-foreground">با {active.counterpart.name ?? "کاربر تیپت"} · {formatToman(active.item.price)}</p>
                </div>
                <Badge variant="soft">{active.role === "buyer" ? "خریدار" : "فروشنده"}</Badge>
              </div>

              <div className="max-h-[420px] space-y-2 overflow-y-auto py-2" aria-live="polite">
                {!messages && <p role="status">در حال بارگذاری پیام‌ها…</p>}
                {messages?.map((message) => {
                  const mine = message.senderId === viewerId;
                  return (
                    <div key={message.id} className={`flex ${mine ? "justify-start" : "justify-end"}`}>
                      <div className={`max-w-[85%] rounded-overlay p-3 text-sm leading-6 ${mine ? "bg-primary text-primary-foreground" : "bg-secondary"}`}>
                        <p className="whitespace-pre-wrap break-words">{message.body}</p>
                        <p className={`mt-1 text-[11px] ${mine ? "text-primary-foreground/70" : "text-muted-foreground"}`}>{fa(new Date(message.createdAt).toLocaleTimeString("fa-IR", { hour: "2-digit", minute: "2-digit" }))}</p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-end gap-2 border-t border-border pt-3">
                <label className="flex-1">
                  <span className="sr-only">متن پیام</span>
                  <textarea className="min-h-11 w-full rounded-control border border-input bg-background p-3" maxLength={1000} value={body} onChange={(event) => setBody(event.target.value)} placeholder="پیامت را بنویس…" />
                </label>
                <Button variant="brand" loading={sending} disabled={!body.trim()} onClick={send}>ارسال</Button>
              </div>
              <p className="text-xs text-muted-foreground">برای امنیت، پرداخت را داخل تیپت انجام بده؛ پیام‌ها فقط برای دو طرف قابل مشاهده‌اند.</p>
            </>
          )}
          {error && <Alert variant="destructive">{error}</Alert>}
        </CardContent>
      </Card>
    </div>
  );
}
