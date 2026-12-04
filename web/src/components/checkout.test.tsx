import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CheckoutFlow } from "@/app/checkout/checkout-flow";

const item = { id: "item-1", title: "کت جین نیلی", price: 1_000_000, sellerName: "سارا", imageUrl: null };

describe("checkout markup", () => {
  it("shows the fee split and labels the test gateway honestly", () => {
    const html = renderToStaticMarkup(<CheckoutFlow item={item} offer={null} feeRate={0.05} gateway="MOCK" gatewayConfigured />);
    expect(html).toContain("۱٬۰۰۰٬۰۰۰ تومان");
    expect(html).toContain("۵۰٬۰۰۰ تومان");
    expect(html).toContain("۱٬۰۵۰٬۰۰۰ تومان");
    expect(html).toContain("درگاه آزمایشی");
    expect(html).toContain("پول واقعی جابه‌جا نمی‌شود");
    expect(html).toContain("نزد تیپت");
  });

  it("uses the accepted offer amount when one is present", () => {
    const html = renderToStaticMarkup(<CheckoutFlow item={item} offer={{ id: "offer-1", amount: 800_000 }} feeRate={0.05} gateway="ZARINPAL" gatewayConfigured />);
    expect(html).toContain("۸۰۰٬۰۰۰ تومان");
    expect(html).toContain("۸۴۰٬۰۰۰ تومان");
    expect(html).toContain("قیمت بر اساس پیشنهاد پذیرفته‌شده");
    expect(html).not.toContain("درگاه آزمایشی");
  });

  it("blocks payment when no gateway is configured", () => {
    const html = renderToStaticMarkup(<CheckoutFlow item={item} offer={null} feeRate={0.05} gateway="ZARINPAL" gatewayConfigured={false} />);
    expect(html).toContain("درگاه پرداخت پیکربندی نشده");
    expect(html).toContain("disabled");
  });
});
