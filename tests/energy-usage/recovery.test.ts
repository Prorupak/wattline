import { describe, expect, it, vi } from "vitest";
import type { EnergyRepository } from "@/features/energy-usage/data/repositories/energy-repository";
import { DataProviderError } from "@/features/energy-usage/data/repositories/energy-repository";
import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import { loadUsage } from "@/features/energy-usage/presentation/load-usage";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { createDemoDataset } from "@/mocks/fixtures/demo-dataset";

/** Fails the first time readings are asked for, then behaves. */
function failsOnce(): EnergyRepository {
  const working = new MockEnergyRepository(createDemoDataset());
  let failed = false;
  return {
    getAccounts: () => working.getAccounts(),
    getAccount: (id) => working.getAccount(id),
    getReadings: (id, range) => {
      if (failed) return working.getReadings(id, range);
      failed = true;
      return Promise.reject(new DataProviderError("connection reset"));
    },
  };
}

describe("recovering from a provider failure", () => {
  it("loads the same account and range when asked again", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    const service = new EnergyUsageService(failsOnce());
    const address = {
      account: "acc-commercial-01",
      from: "2026-11-01",
      to: "2026-11-30",
    };

    expect((await loadUsage(service, address)).state).toEqual({
      status: "provider-failure",
    });
    const retried = await loadUsage(service, address);

    expect(retried.state).toMatchObject({
      status: "success",
      report: {
        account: { id: "acc-commercial-01" },
        range: { from: "2026-11-01", to: "2026-11-30" },
      },
    });
    vi.restoreAllMocks();
  });
});
