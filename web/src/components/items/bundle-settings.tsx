"use client";

import { useEffect, useState } from "react";
import { Alert } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/input";

export function BundleSettings() {
  const [percent, setPercent] = useState("0");
  const [minItems, setMinItems] = useState("2");
  const [auth, setAuth] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    void (async () => {
      const response = await fetch("/api/seller/settings");
      if (response.status === 401) return setAuth(true);
      if (!response.ok) return;
      const payload = await response.json();
      if (payload.settings) {
        setPercent(String(payload.settings.bundleDiscountPercent));
        setMinItems(String(payload.settings.bundleMinItems));
      }
    })();
  }, []);

  if (auth) return null;

  async function save() {
    setSaving(true); setMessage(""); setError("");
    const response = await fetch("/api/seller/settings", {
      method: "PUT",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ bundleDiscountPercent: Number(percent), bundleMinItems: Number(minItems) }),
    });
    const payload = await response.json();
    setSaving(false);
    if (!response.ok) return setError(payload.error || "ذخیرهٔ تخفیف ناموفق بود.");
    setMessage(`تخفیف ست: ${payload.settings.bundleDiscountPercent}٪ از ${payload.settings.bundleMinItems} کالا.`);
  }

  return (
    <section aria-label="تخفیف ست" className="space-y-3 rounded-surface border border-border bg-card p-5">
      <h2 className="text-xl font-semibold">تخفیف خرید ست</h2>
      <p className="text-sm text-muted-foreground">وقتی خریدار چند کالا از تو انتخاب می‌کند، این تخفیف خودکار روی جمع قیمت اعمال می‌شود.</p>
      <div className="flex flex-wrap items-end gap-3">
        <Field label="درصد تخفیف" htmlFor="bundle-percent"><Input id="bundle-percent" type="number" dir="ltr" min={0} max={50} value={percent} onChange={(e) => setPercent(e.target.value)} /></Field>
        <Field label="حداقل تعداد کالا" htmlFor="bundle-min"><Input id="bundle-min" type="number" dir="ltr" min={2} max={10} value={minItems} onChange={(e) => setMinItems(e.target.value)} /></Field>
        <Button variant="brand" loading={saving} onClick={save}>ذخیرهٔ تخفیف</Button>
      </div>
      {message && <Alert variant="success">{message}</Alert>}
      {error && <Alert variant="destructive">{error}</Alert>}
    </section>
  );
}
