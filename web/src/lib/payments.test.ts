import { describe, expect, it } from "vitest";
import {
  buildCallbackUrl,
  classifyZarinpalCode,
  isPaymentConfigured,
  resolveGatewayName,
  toRial,
  zarinpalStartUrl,
} from "./payments";

describe("payments", () => {
  it("converts toman to rial for the gateway", () => {
    expect(toRial(1_050_000)).toBe(10_500_000);
    expect(toRial(999)).toBe(9_990);
    expect(() => toRial(0)).toThrow();
    expect(() => toRial(-5)).toThrow();
  });

  it("selects the gateway explicitly instead of guessing", () => {
    expect(resolveGatewayName("zarinpal")).toBe("ZARINPAL");
    expect(resolveGatewayName(" ZarinPal ")).toBe("ZARINPAL");
    expect(resolveGatewayName("mock")).toBe("MOCK");
    expect(resolveGatewayName(undefined)).toBe("MOCK");
    expect(resolveGatewayName("paypal")).toBe("MOCK");
  });

  it("refuses mock payments in production unless explicitly allowed", () => {
    const env = process.env as Record<string, string | undefined>;
    const previousNodeEnv = env.NODE_ENV;
    const previousAllowMock = env.PAYMENT_ALLOW_MOCK;
    try {
      env.NODE_ENV = "production";
      delete env.PAYMENT_ALLOW_MOCK;
      expect(isPaymentConfigured("MOCK", undefined)).toBe(false);
      env.PAYMENT_ALLOW_MOCK = "1";
      expect(isPaymentConfigured("MOCK", undefined)).toBe(true);
      expect(isPaymentConfigured("ZARINPAL", "short")).toBe(false);
      expect(isPaymentConfigured("ZARINPAL", "a".repeat(36))).toBe(true);
    } finally {
      env.NODE_ENV = previousNodeEnv;
      if (previousAllowMock === undefined) delete env.PAYMENT_ALLOW_MOCK;
      else env.PAYMENT_ALLOW_MOCK = previousAllowMock;
    }
  });

  it("builds the callback and gateway URLs", () => {
    const callback = buildCallbackUrl("https://tippet.example", "A00000000000000000000000000000123456", "OK");
    expect(callback).toBe("https://tippet.example/api/payments/callback?authority=A00000000000000000000000000000123456&status=OK");
    expect(zarinpalStartUrl("A123", false)).toBe("https://payment.zarinpal.com/pg/StartPay/A123");
    expect(zarinpalStartUrl("A123", true)).toBe("https://sandbox.zarinpal.com/pg/StartPay/A123");
  });

  it("treats 100 and 101 as verified and everything else as failed", () => {
    expect(classifyZarinpalCode(100).ok).toBe(true);
    expect(classifyZarinpalCode(101).ok).toBe(true);
    expect(classifyZarinpalCode(-51).ok).toBe(false);
    expect(classifyZarinpalCode(undefined).ok).toBe(false);
  });
});
