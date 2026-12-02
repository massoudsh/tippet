import { en } from "./utils";

export const slots = ["layer", "base", "bottom"] as const;
export type Slot = (typeof slots)[number];

export const slotLabels: Record<Slot, string> = {
  layer: "لایهٔ بیرونی", base: "بالاتنه", bottom: "شلوار",
};

export type StudioItem = {
  id: string;
  title: string;
  color: string;
  slot: Slot;
  size: string;
  width: number;
  price: number;
  material: string;
  wear: string;
  repair: string;
  comps: readonly number[];
};

export const studioItems: readonly StudioItem[] = [
  { id: "denim", title: "کت جین نیلی", color: "#87a6c5", slot: "layer", size: "M", width: 54, price: 1_480_000, material: "جین پنبه‌ای", wear: "رنگ‌رفتگی سرآستین چپ", repair: "دکمهٔ پایین تعویض شده", comps: [1_250_000, 1_420_000, 1_600_000] },
  { id: "cream", title: "بلوز بافت شیری", color: "#dfcb9f", slot: "base", size: "M", width: 48, price: 590_000, material: "ترکیب پنبه و اکریلیک", wear: "پرز جزئی در زیر آستین", repair: "تعمیر گزارش نشده", comps: [620_000, 690_000, 740_000] },
  { id: "charcoal", title: "شلوار پارچه‌ای زغالی", color: "#a5a6b5", slot: "bottom", size: "38", width: 38, price: 820_000, material: "ترکیب پشم و پلی‌استر", wear: "خط اتوی قدیمی روی پاچه", repair: "قد شلوار کوتاه شده", comps: [740_000, 850_000, 900_000] },
  { id: "olive", title: "کت کار زیتونی", color: "#a7ad78", slot: "layer", size: "L", width: 57, price: 1_050_000, material: "کتان ضخیم", wear: "لکهٔ کوچک کنار جیب", repair: "دوخت جیب تقویت شده", comps: [900_000, 1_020_000, 1_150_000] },
  { id: "brick", title: "پیراهن آجری", color: "#dc9e89", slot: "base", size: "M", width: 52, price: 710_000, material: "کتان سبک", wear: "تاخوردگی یقه", repair: "تعمیر گزارش نشده", comps: [490_000, 555_000, 650_000] },
  { id: "sand", title: "شلوار کتان شنی", color: "#cbb794", slot: "bottom", size: "40", width: 40, price: 640_000, material: "کتان پنبه‌ای", wear: "ساییدگی خفیف روی لبهٔ جیب", repair: "تعمیر گزارش نشده", comps: [570_000, 660_000, 720_000] },
];

export const drops = [
  { id: "city", title: "خیابان ولیعصر", story: "جین نیلی، بافت شیری و شلوار زغالی برای یک عصر شهری.", items: ["denim", "cream", "charcoal"], budget: 2_500_000 },
  { id: "weekend", title: "جمعهٔ بازار", story: "رنگ‌های خاکی و پارچه‌های ساده برای وقت‌گذرانی آخر هفته.", items: ["olive", "brick", "sand"], budget: 2_200_000 },
  { id: "cafe", title: "از کار تا کافه", story: "کت کار و بافت روشن با شلوار پارچه‌ای؛ یک ست برای دو مقصد.", items: ["olive", "cream", "charcoal"], budget: 2_500_000 },
] as const;

export function itemsForDrop(drop: (typeof drops)[number]) {
  return slots.map((slot) => studioItems.find((item) => item.slot === slot && drop.items.some((id) => id === item.id))!);
}

export function capsuleTotals(items: readonly StudioItem[], budget: number) {
  const total = items.reduce((sum, item) => sum + item.price, 0);
  return { total, remaining: budget - total };
}

export function widthDifference(item: StudioItem, reference: string) {
  const normalized = en(reference.trim());
  if (!/^\d{2,3}$/.test(normalized)) return null;
  const cm = Number(normalized);
  return cm >= 25 && cm <= 100 ? item.width - cm : null;
}

export function comparableRange(comps: readonly number[], price: number) {
  const sorted = [...comps].sort((a, b) => a - b);
  if (!sorted.length) return null;
  const middle = Math.floor(sorted.length / 2);
  const median = sorted.length % 2 ? sorted[middle] : Math.round((sorted[middle - 1] + sorted[middle]) / 2);
  const min = sorted[0];
  const max = sorted[sorted.length - 1];
  return { min, max, median, position: price < min ? "below" : price > max ? "above" : "inside" } as const;
}
