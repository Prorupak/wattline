/**
 * Replaces `src/server/composition.ts` in a throwaway copy of the project, so
 * the browser suite can break the provider. It never ships.
 */
import "server-only";
import { existsSync, readFileSync } from "node:fs";
import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import {
  DataProviderError,
  type EnergyRepository,
} from "@/features/energy-usage/data/repositories/energy-repository";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { createEnergyApi } from "@/lib/api/handlers";
import { createDemoDataset } from "@/mocks/fixtures/demo-dataset";

const SECRET_DETAIL = "upstream-secret-host:5432 refused";

function failIfAsked(): void {
  const flag = process.env.WATTLINE_FAILURE_FLAG;
  if (flag === undefined || !existsSync(flag)) return;
  if (readFileSync(flag, "utf8") === "provider") {
    throw new DataProviderError(SECRET_DETAIL);
  }
  throw new Error(SECRET_DETAIL);
}

const mock = new MockEnergyRepository(createDemoDataset());

const repository: EnergyRepository = {
  getAccounts: () => mock.getAccounts(),
  getAccount: (id) => mock.getAccount(id),
  getReadings: async (id, range) => {
    failIfAsked();
    return mock.getReadings(id, range);
  },
};

export const energyUsageService = new EnergyUsageService(repository);

export const energyApi = createEnergyApi(energyUsageService);
