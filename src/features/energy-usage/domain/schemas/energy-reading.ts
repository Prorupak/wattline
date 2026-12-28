import { z } from "zod";
import {
  accountIdSchema,
  meterIdSchema,
} from "@/features/accounts/domain/account";
import { isoDateSchema } from "@/lib/dates/iso-date";
import { wattHoursSchema } from "./energy";

export const readingIdSchema = z.string().min(1).brand<"ReadingId">();

const readingFields = {
  id: readingIdSchema,
  accountId: accountIdSchema,
  meterId: meterIdSchema,
  date: isoDateSchema,
};

/**
 * Energy used on one calendar day, not a cumulative meter total. The strict
 * objects reject a missing reading that carries a consumption value.
 */
export const energyReadingSchema = z.discriminatedUnion("quality", [
  z.strictObject({
    ...readingFields,
    quality: z.enum(["measured", "estimated"]),
    consumptionWh: wattHoursSchema,
  }),
  z.strictObject({ ...readingFields, quality: z.literal("missing") }),
]);

export type EnergyReading = z.infer<typeof energyReadingSchema>;
