import type { Tariff } from "@/features/accounts/domain/account";
import type { Currency, Money } from "@/lib/currency/money";
import { WATT_HOURS_PER_KWH, type WattHours } from "../schemas/energy";

const MICROS_PER_MINOR_UNIT = { GBP: 10_000 } satisfies Record<
  Currency,
  number
>;

/**
 * An estimate, not an invoice. Call it once with a period total: it rounds half
 * up to the minor unit, so a sum of daily costs would drift.
 */
export function estimateCost(
  energy: WattHours,
  tariff: Tariff,
  currency: Currency,
): Money {
  const divisor = WATT_HOURS_PER_KWH * MICROS_PER_MINOR_UNIT[currency];
  const amountMinor = Math.floor(
    (energy * tariff.microsPerKwh + divisor / 2) / divisor,
  );
  return { amountMinor, currency };
}
