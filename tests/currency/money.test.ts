import { describe, expect, it } from "vitest";
import { formatMoney } from "@/lib/currency/money";

describe("formatMoney", () => {
  it.each([
    [0, "£0.00"],
    [5, "£0.05"],
    [123456, "£1,234.56"],
  ])("formats %i pence as %s", (amountMinor, expected) => {
    expect(formatMoney({ amountMinor, currency: "GBP" })).toBe(expected);
  });
});
