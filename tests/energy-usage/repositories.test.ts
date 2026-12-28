import { describe, expect, it } from "vitest";
import { accountIdSchema } from "@/features/accounts/domain/account";
import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import {
  DataProviderError,
  type EnergyRepository,
} from "@/features/energy-usage/data/repositories/energy-repository";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { dateRange, eachDay } from "@/lib/dates/date-range";
import {
  commercialAccount,
  residentialAccount,
} from "@/mocks/fixtures/accounts";
import { createDemoDataset } from "@/mocks/fixtures/demo-dataset";
import { JsonEnergyRepository } from "../support/json-energy-repository";

const dataset = createDemoDataset();
const shuffledJson = JSON.stringify(
  dataset.map(({ account, readings }) => ({
    account,
    readings: [...readings].reverse(),
  })),
);

const mock = new MockEnergyRepository(dataset);
const json = new JsonEnergyRepository(() => Promise.resolve(shuffledJson));

const unknownId = accountIdSchema.parse("acc-unknown");
const range = dateRange("2026-02-26", "2026-03-10");

describe.each<[string, EnergyRepository]>([
  ["mock provider", mock],
  ["JSON provider", json],
])("repository contract: %s", (_name, repository) => {
  it("returns both accounts", async () => {
    const accounts = await repository.getAccounts();
    expect(accounts).toEqual([residentialAccount, commercialAccount]);
  });

  it("returns one account by id, or null when there is none", async () => {
    expect(await repository.getAccount(commercialAccount.id)).toEqual(
      commercialAccount,
    );
    expect(await repository.getAccount(unknownId)).toBeNull();
  });

  it("returns every date in the range once, in order, with both ends", async () => {
    const readings = await repository.getReadings(residentialAccount.id, range);
    expect(readings.map((reading) => reading.date)).toEqual(eachDay(range));
  });

  it.each([residentialAccount, commercialAccount])(
    "returns only the readings of $id",
    async (account) => {
      const readings = await repository.getReadings(account.id, range);
      expect(readings).toHaveLength(13);
      expect(new Set(readings.map((reading) => reading.accountId))).toEqual(
        new Set([account.id]),
      );
    },
  );

  it("has no readings for an unknown account", async () => {
    expect(await repository.getReadings(unknownId, range)).toEqual([]);
  });
});

describe("interchangeable repositories", () => {
  it.each([residentialAccount, commercialAccount])(
    "give $id the same usage report",
    async ({ id }) => {
      const selection = { kind: "preset", days: 90 } as const;
      const fromMock = await new EnergyUsageService(mock).getUsage(
        id,
        selection,
      );
      const fromJson = await new EnergyUsageService(json).getUsage(
        id,
        selection,
      );
      expect(fromMock.ok).toBe(true);
      expect(fromJson).toEqual(fromMock);
    },
  );

  it.each([
    ["malformed JSON", "{"],
    ["data that breaks the schema", '[{"account":{},"readings":[]}]'],
  ])("reject %s with DataProviderError", async (_name, text) => {
    const repository = new JsonEnergyRepository(() => Promise.resolve(text));
    await expect(repository.getAccounts()).rejects.toThrow(DataProviderError);
  });
});
