import {
  accountSchema,
  type Account,
} from "@/features/accounts/domain/account";
import { dateRange } from "@/lib/dates/date-range";

/** Fixed, so the demo does not change with the system clock. */
export const DEMO_COVERAGE = dateRange("2025-12-01", "2026-11-30");

/** Fictional household. */
export const residentialAccount: Account = accountSchema.parse({
  id: "acc-residential-01",
  reference: "WL-R-100201",
  displayName: "Rowan Cottage (fictional)",
  type: "residential",
  meter: { id: "meter-residential-01", serialNumber: "DEMO-R-0001" },
  timezone: "Europe/London",
  currency: "GBP",
  tariff: { name: "Demo Home Flat", microsPerKwh: 285_000 },
  coverage: DEMO_COVERAGE,
});

/** Fictional small office and workshop. */
export const commercialAccount: Account = accountSchema.parse({
  id: "acc-commercial-01",
  reference: "WL-C-200301",
  displayName: "Tern Street Workshop (fictional)",
  type: "commercial",
  meter: { id: "meter-commercial-01", serialNumber: "DEMO-C-0001" },
  timezone: "Europe/London",
  currency: "GBP",
  tariff: { name: "Demo Business Flat", microsPerKwh: 240_000 },
  coverage: DEMO_COVERAGE,
});
