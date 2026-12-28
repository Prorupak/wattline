import { z } from "zod";
import { currencySchema } from "@/lib/currency/money";
import { dateRangeSchema } from "@/lib/dates/date-range";

export const accountIdSchema = z
  .string({ error: "Expected an account id." })
  .regex(/^[a-z0-9][a-z0-9-]{0,63}$/, {
    error: "Expected lowercase letters, digits and hyphens.",
  })
  .brand<"AccountId">();

export type AccountId = z.infer<typeof accountIdSchema>;

export const meterIdSchema = z.string().min(1).brand<"MeterId">();

export type MeterId = z.infer<typeof meterIdSchema>;

/** One flat rate. Taxes, standing charges and time-of-use rates are excluded. */
export const tariffSchema = z.object({
  name: z.string().min(1),
  /** Millionths of a major currency unit, so 285000 is £0.285 per kWh. */
  microsPerKwh: z.int().nonnegative(),
});

export type Tariff = z.infer<typeof tariffSchema>;

export const accountSchema = z.object({
  id: accountIdSchema,
  reference: z.string().min(1),
  displayName: z.string().min(1),
  type: z.enum(["residential", "commercial"]),
  meter: z.object({ id: meterIdSchema, serialNumber: z.string().min(1) }),
  /** The meter's local timezone. Reading dates are calendar days in it. */
  timezone: z.enum(["Europe/London"]),
  currency: currencySchema,
  tariff: tariffSchema,
  /** The outer bounds of the data. A day inside them may have no record. */
  coverage: dateRangeSchema,
});

export type Account = z.infer<typeof accountSchema>;
