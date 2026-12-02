"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { capsuleTotals, comparableRange, drops, itemsForDrop, slotLabels, studioItems, widthDifference, type Slot, type StudioItem } from "@/lib/studio";
import { fa, formatToman } from "@/lib/utils";

type Drop = (typeof drops)[number];
const budgets = [2_200_000, 2_500_000, 3_000_000];

function Panel({ id, number, title, children }: { id: string; number: number; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="space-y-4 rounded-surface border border-border bg-card p-5 sm:p-6">
      <h2 id={id} className="flex items-center gap-3 text-xl font-bold">
        <span aria-hidden="true" className="grid size-9 shrink-0 place-items-center rounded-full bg-primary/10 text-sm text-foreground">{fa(number)}</span>
        {title}
      </h2>
      {children}
    </section>
  );
}

export function SecondhandStudio() {
  const [drop, setDrop] = useState<Drop>(drops[0]);
  const [items, setItems] = useState(() => itemsForDrop(drops[0]));
  const [budget, setBudget] = useState<number>(drops[0].budget);
  const [activeSlot, setActiveSlot] = useState<Slot>("layer");
  const [references, setReferences] = useState<Partial<Record<Slot, string>>>({});
  const item = items.find((piece) => piece.slot === activeSlot)!;
  const { total, remaining } = capsuleTotals(items, budget);
  const reference = references[activeSlot] ?? "";
  const difference = widthDifference(item, reference);
  const range = comparableRange(item.comps, item.price);
  const measure = activeSlot === "bottom" ? "عرض کمر" : "عرض سینه";

  function loadDrop(next: Drop) {
    setDrop(next);
    setItems(itemsForDrop(next));
    setBudget(next.budget);
    setActiveSlot("layer");
  }

  function swap(next: StudioItem) {
    setItems((current) => current.map((piece) => piece.slot === next.slot ? next : piece));
    setActiveSlot(next.slot);
  }

  return (
    <div className="space-y-5">
      <Panel id="studio-drops" number={1} title="دراپ‌های محله‌ای">
        <p className="text-sm leading-7 text-muted-foreground">یک داستان انتخاب کن تا سه تکهٔ پیشنهادی و بودجهٔ اولیه در ست بنشینند.</p>
        <div className="grid gap-3 sm:grid-cols-3">
          {drops.map((entry) => <Button key={entry.id} aria-pressed={drop.id === entry.id} variant={drop.id === entry.id ? "default" : "outline"} onClick={() => loadDrop(entry)}>{entry.title}</Button>)}
        </div>
        <p role="status" className="rounded-control bg-muted p-3 text-sm leading-7">{drop.story}</p>
      </Panel>

      <Panel id="studio-capsule" number={2} title="ست سه‌تکه با سقف بودجه">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <label className="grid gap-1 text-sm font-medium">
            سقف بودجهٔ ست
            <select className="min-h-11 rounded-control border border-input bg-background px-3 focus-visible:outline focus-visible:outline-ring" value={budget} onChange={(event) => setBudget(Number(event.target.value))}>
              {budgets.map((value) => <option key={value} value={value}>{formatToman(value)}</option>)}
            </select>
          </label>
          <p role="status" className="text-sm leading-7">
            جمع ست: <strong>{formatToman(total)}</strong><br />
            {remaining < 0 ? `${formatToman(-remaining)} بالاتر از بودجه` : remaining === 0 ? "دقیقاً روی سقف بودجه" : `${formatToman(remaining)} از بودجه باقی مانده`}
          </p>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {items.map((piece) => {
            const alternate = studioItems.find((candidate) => candidate.slot === piece.slot && candidate.id !== piece.id)!;
            return (
              <article key={piece.slot} className="grid content-start gap-2 rounded-overlay border border-border bg-background p-3">
                <div aria-hidden="true" className="h-12 rounded-control" style={{ backgroundColor: piece.color }} />
                <p className="text-xs text-muted-foreground">{slotLabels[piece.slot]}</p>
                <h3 className="font-semibold">{piece.title}</h3>
                <p className="text-sm">{formatToman(piece.price)}</p>
                <Button size="sm" variant="outline" onClick={() => swap(alternate)}>جایگزین با {alternate.title}</Button>
              </article>
            );
          })}
        </div>
      </Panel>

      <section aria-labelledby="studio-inspect" className="space-y-3 rounded-surface border border-border bg-card p-5 sm:p-6">
        <h2 id="studio-inspect" className="text-xl font-bold">کدام تکه را بررسی کنیم؟</h2>
        <p className="text-sm text-muted-foreground">سه ابزار پایین، جزئیات همان تکه را نشان می‌دهند.</p>
        <div className="flex flex-wrap gap-2">
          {items.map((piece) => <Button key={piece.slot} size="sm" aria-pressed={item.id === piece.id} variant={item.id === piece.id ? "default" : "outline"} onClick={() => setActiveSlot(piece.slot)}>{piece.title}</Button>)}
        </div>
        <p role="status" className="text-sm">در حال بررسی: <strong>{item.title}</strong></p>
      </section>

      <div className="grid gap-4 lg:grid-cols-3">
        <Panel id="studio-fit" number={3} title="آینهٔ اندازه">
          <p className="text-sm leading-7">سایز برچسب: <bdi>{fa(item.size)}</bdi> · {measure} این تکه: {fa(item.width)} سانتی‌متر</p>
          <label className="grid gap-1 text-sm">
            {measure} لباس مشابه خودت (سانتی‌متر)
            <input className="min-h-11 w-full rounded-control border border-input bg-background px-3 focus-visible:outline focus-visible:outline-ring" aria-describedby="studio-fit-hint" inputMode="numeric" value={reference} onChange={(event) => setReferences({ ...references, [activeSlot]: event.target.value })} maxLength={3} placeholder="مثلاً ۵۲" />
          </label>
          <p id="studio-fit-hint" className="text-xs leading-6 text-muted-foreground">لباس را روی سطح صاف اندازه بگیر، نه دور بدن. این مقایسه تضمین تن‌خور نیست.</p>
          <p role="status" className="text-sm leading-7">{!reference.trim() ? "اندازه را وارد کن تا اختلاف را ببینی." : difference === null ? "یک عدد صحیح بین ۲۵ و ۱۰۰ وارد کن." : difference === 0 ? "عرض هر دو لباس برابر است." : `این تکه ${fa(Math.abs(difference))} سانتی‌متر ${difference > 0 ? "پهن‌تر" : "باریک‌تر"} از لباس توست.`}</p>
        </Panel>

        <Panel id="studio-passport" number={4} title="گذرنامهٔ لباس">
          <dl className="space-y-2 text-sm leading-7">
            <div><dt className="font-semibold">جنس گزارش‌شده</dt><dd>{item.material}</dd></div>
            <div><dt className="font-semibold">رد استفاده</dt><dd>{item.wear}</dd></div>
          </dl>
          <details className="rounded-control bg-muted p-3 text-sm">
            <summary className="cursor-pointer font-semibold">سابقهٔ تعمیر و تغییر</summary>
            <p className="mt-2 leading-7">{item.repair}</p>
          </details>
          <p className="text-xs leading-6 text-muted-foreground">گزارش فروشندهٔ فرضی؛ بدون کارشناسی یا تأیید اصالت.</p>
        </Panel>

        <Panel id="studio-price" number={5} title="رادار قیمت">
          {range && <>
            <dl className="space-y-2 text-sm leading-7">
              <div><dt className="font-semibold">قیمت آگهی نمونه</dt><dd>{formatToman(item.price)}</dd></div>
              <div><dt className="font-semibold">بازهٔ فروش‌های فرضی</dt><dd>{formatToman(range.min)} تا {formatToman(range.max)}</dd></div>
              <div><dt className="font-semibold">میانهٔ {fa(item.comps.length)} فروش فرضی</dt><dd>{formatToman(range.median)}</dd></div>
            </dl>
            <p className="rounded-control bg-muted p-3 text-sm">{range.position === "below" ? "پایین‌تر از بازهٔ نمونه" : range.position === "above" ? "بالاتر از بازهٔ نمونه" : "در بازهٔ نمونه"}</p>
          </>}
          <p className="text-xs leading-6 text-muted-foreground">این عددها از فروش واقعی نیامده‌اند و قیمت بازار نیستند.</p>
        </Panel>
      </div>
    </div>
  );
}
