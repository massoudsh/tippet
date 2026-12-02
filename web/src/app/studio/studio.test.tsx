import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { SecondhandStudio } from "./studio";

// Exercise the initial guest scenario without a browser or database.
describe("secondhand studio guest markup", () => {
  it("renders all five tools around the same starter capsule", () => {
    const html = renderToStaticMarkup(<SecondhandStudio />);
    for (const id of ["drops", "capsule", "fit", "passport", "price"]) {
      expect(html).toContain(`aria-labelledby="studio-${id}"`);
    }
    expect(html).toContain("کت جین نیلی");
    expect(html).toContain("۳۹۰٬۰۰۰ تومان بالاتر از بودجه");
    expect(html).toContain("جایگزین با کت کار زیتونی");
    expect(html).toContain("بدون کارشناسی یا تأیید اصالت");
    expect(html).toContain("قیمت بازار نیستند");
  });
});
