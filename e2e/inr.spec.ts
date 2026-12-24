import { expect, test } from "@playwright/test";
import { compactINR } from "../src/runtime/inr";

test("large INR amounts use Indian units only for display", () => {
  expect(compactINR(99_999, "INR")).toBeUndefined();
  expect(compactINR(100_000, "INR")).toBe("₹1 L");
  expect(compactINR(125_000, "INR")).toBe("₹1.25 L");
  expect(compactINR(-675_000, "INR")).toBe("-₹6.75 L");
  expect(compactINR(9_999_999, "INR")).toBe("₹1 Cr");
  expect(compactINR(10_000_000, "INR")).toBe("₹1 Cr");
  expect(compactINR(16_288_946, "INR")).toBe("₹1.63 Cr");
  expect(compactINR(10_000_000_000, "INR")).toBe("₹1,000 Cr");
  for (const code of ["USD", "EUR", "GBP", "SAR", "AED"])
    expect(compactINR(10_000_000, code)).toBeUndefined();
});
