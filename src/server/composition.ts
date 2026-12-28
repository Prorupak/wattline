import "server-only";
import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { createDemoDataset } from "@/mocks/fixtures/demo-dataset";

/** The only place that chooses a data provider. */
export const energyUsageService = new EnergyUsageService(
  new MockEnergyRepository(createDemoDataset()),
);
