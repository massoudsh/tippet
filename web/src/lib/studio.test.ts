import { describe, expect, it } from "vitest";
import { capsuleTotals, comparableRange, drops, itemsForDrop, slots, studioItems, widthDifference } from "./studio";

describe("secondhand studio fixtures", () => {
  it("loads a complete, distinct three-piece capsule for each drop", () => {
    const capsules = drops.map((drop) => itemsForDrop(drop));
    for (const capsule of capsules) expect(capsule.map((item) => item.slot)).toEqual(slots);
    expect(new Set(capsules.map((capsule) => capsule.map((item) => item.id).join(","))).size).toBe(drops.length);
    expect(new Set(studioItems.map(({ id }) => id)).size).toBe(studioItems.length);
    for (const slot of slots) expect(studioItems.filter((item) => item.slot === slot)).toHaveLength(2);
  });

  it("updates the budget from over to under after an affordable swap", () => {
    const original = itemsForDrop(drops[0]);
    const [replacement] = itemsForDrop(drops[1]);
    expect(capsuleTotals(original, drops[0].budget)).toEqual({ total: 2_890_000, remaining: -390_000 });
    expect(capsuleTotals([replacement, ...original.slice(1)], drops[0].budget)).toEqual({ total: 2_460_000, remaining: 40_000 });
  });

  it("compares flat widths with Latin, Persian, and Arabic digits", () => {
    const [jacket] = itemsForDrop(drops[0]);
    expect(widthDifference(jacket, "۵۲")).toBe(2);
    expect(widthDifference(jacket, "٥٨")).toBe(-4);
    expect(widthDifference(jacket, "54")).toBe(0);
    for (const invalid of ["", "۲۴", "۱۰۱", "۵.۵", "۵۲cm"]) expect(widthDifference(jacket, invalid)).toBeNull();
  });

  it("ranks the asking price against a sorted copy of sold comparables", () => {
    const comps = [650, 490, 555, 500];
    expect(comparableRange(comps, 710)).toEqual({ min: 490, max: 650, median: 528, position: "above" });
    expect(comparableRange(comps, 480)?.position).toBe("below");
    expect(comparableRange(comps, 650)?.position).toBe("inside");
    expect(comparableRange([], 650)).toBeNull();
    expect(comps).toEqual([650, 490, 555, 500]);
  });
});
