import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import type { UsageReport } from "@/features/energy-usage/services/energy-usage-service";
import { dateRange } from "@/lib/dates/date-range";
import { residentialAccount } from "@/mocks/fixtures/accounts";
import { createDemoDataset } from "@/mocks/fixtures/demo-dataset";

export const service = new EnergyUsageService(
  new MockEnergyRepository(createDemoDataset()),
);

export async function residentialReport(
  from: string,
  to: string,
): Promise<UsageReport> {
  const result = await service.getUsage(residentialAccount.id, {
    kind: "custom",
    range: dateRange(from, to),
  });
  if (!result.ok) throw new Error(`No report: ${result.error.kind}`);
  return result.value;
}
