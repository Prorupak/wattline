import { z } from "zod";

export const currencySchema = z.enum(["GBP"]);

export type Currency = z.infer<typeof currencySchema>;

export const moneySchema = z.object({
  amountMinor: z.int().nonnegative(),
  currency: currencySchema,
});

/** `amountMinor` is a whole number of minor units, which is pence for GBP. */
export type Money = z.infer<typeof moneySchema>;

const MINOR_UNITS_PER_MAJOR = { GBP: 100 } satisfies Record<Currency, number>;

export function formatMoney(money: Money, locale = "en-GB"): string {
  return new Intl.NumberFormat(locale, {
    style: "currency",
    currency: money.currency,
  }).format(money.amountMinor / MINOR_UNITS_PER_MAJOR[money.currency]);
}
