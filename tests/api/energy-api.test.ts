import { afterEach, describe, expect, it, vi } from "vitest";
import { MockEnergyRepository } from "@/features/energy-usage/data/providers/mock-energy-repository";
import {
  DataProviderError,
  type EnergyRepository,
} from "@/features/energy-usage/data/repositories/energy-repository";
import { EnergyUsageService } from "@/features/energy-usage/services/energy-usage-service";
import { createEnergyApi } from "@/lib/api/handlers";
import { readingsFrom, testAccount } from "../support/builders";
import { failingRepository } from "../support/failing-repository";

const account = testAccount({ from: "2026-01-01", to: "2026-01-30" });

const apiFor = (repository: EnergyRepository) =>
  createEnergyApi(new EnergyUsageService(repository));

const api = apiFor(
  new MockEnergyRepository([
    { account, readings: readingsFrom("2026-01-01", [10, "missing"], account) },
  ]),
);

const usageQuery = (params: Record<string, string>) =>
  new URLSearchParams({
    accountId: "acc-test",
    from: "2026-01-01",
    to: "2026-01-02",
    ...params,
  });

async function read(response: Response) {
  const body: unknown = await response.json();
  return {
    status: response.status,
    cacheControl: response.headers.get("Cache-Control"),
    body,
  };
}

describe("successful requests", () => {
  it("lists the accounts", async () => {
    expect(await read(await api.listAccounts())).toEqual({
      status: 200,
      cacheControl: "no-store",
      body: { ok: true, data: [account] },
    });
  });

  it("returns one account", async () => {
    expect(await read(await api.getAccount({ accountId: "acc-test" }))).toEqual(
      {
        status: 200,
        cacheControl: "no-store",
        body: { ok: true, data: account },
      },
    );
  });

  it("returns a usage report", async () => {
    expect(await read(await api.getUsage(usageQuery({})))).toMatchObject({
      status: 200,
      cacheControl: "no-store",
      body: {
        ok: true,
        data: {
          range: { from: "2026-01-01", to: "2026-01-02" },
          summary: {
            coveragePercent: 50,
            usage: {
              totalWh: 10_000,
              estimatedCost: { amountMinor: 250, currency: "GBP" },
            },
          },
          days: [
            { date: "2026-01-01", quality: "measured", consumptionWh: 10_000 },
            { date: "2026-01-02", quality: "missing" },
          ],
        },
      },
    });
  });

  it("returns 200 with no usage figures when the range has no data", async () => {
    const query = usageQuery({ from: "2026-01-02", to: "2026-01-05" });
    expect(await read(await api.getUsage(query))).toMatchObject({
      status: 200,
      body: { ok: true, data: { summary: { usage: { kind: "no-data" } } } },
    });
  });
});

describe("invalid requests", () => {
  it("names every missing parameter", async () => {
    expect(await read(await api.getUsage(new URLSearchParams()))).toMatchObject(
      {
        status: 400,
        cacheControl: "no-store",
        body: {
          ok: false,
          error: {
            code: "VALIDATION_ERROR",
            details: [
              { parameter: "accountId" },
              { parameter: "from" },
              { parameter: "to" },
            ],
          },
        },
      },
    );
  });

  it.each([
    ["a date that does not exist", { to: "2026-02-30" }, "to"],
    ["a date in another format", { from: "01/01/2026" }, "from"],
    ["a reversed range", { from: "2026-01-05" }, "to"],
    ["a malformed account id", { accountId: "../etc" }, "accountId"],
  ])("rejects %s", async (_name, params, parameter) => {
    expect(await read(await api.getUsage(usageQuery(params)))).toMatchObject({
      status: 400,
      body: { error: { code: "VALIDATION_ERROR", details: [{ parameter }] } },
    });
  });

  it.each(["accountId", "from", "to"])(
    "rejects a repeated %s",
    async (parameter) => {
      const query = usageQuery({});
      query.append(parameter, query.get(parameter) ?? "");
      expect(await read(await api.getUsage(query))).toMatchObject({
        status: 400,
        body: { error: { code: "VALIDATION_ERROR", details: [{ parameter }] } },
      });
    },
  );

  it("rejects a malformed account id in the path", async () => {
    expect(
      await read(await api.getAccount({ accountId: "Not An Id" })),
    ).toMatchObject({
      status: 400,
      body: { error: { code: "VALIDATION_ERROR" } },
    });
  });

  it("returns 404 for an unknown account", async () => {
    const expected = {
      status: 404,
      body: { ok: false, error: { code: "ACCOUNT_NOT_FOUND" } },
    };
    expect(
      await read(await api.getAccount({ accountId: "acc-unknown" })),
    ).toMatchObject(expected);
    expect(
      await read(await api.getUsage(usageQuery({ accountId: "acc-unknown" }))),
    ).toMatchObject(expected);
  });

  it.each([
    ["before coverage", { from: "2025-12-31" }],
    ["in the future", { from: "2090-01-01", to: "2090-01-02" }],
  ])("returns 422 for a range %s", async (_name, params) => {
    expect(await read(await api.getUsage(usageQuery(params)))).toMatchObject({
      status: 422,
      body: {
        error: {
          code: "RANGE_OUT_OF_COVERAGE",
          details: { coverage: { from: "2026-01-01", to: "2026-01-30" } },
        },
      },
    });
  });
});

describe("server failures", () => {
  afterEach(() => vi.restoreAllMocks());

  it.each([
    [502, "PROVIDER_FAILURE", new DataProviderError("db://secret-host down")],
    [500, "INTERNAL_ERROR", new TypeError("secret-host is undefined")],
  ])(
    "returns %i %s without internals, and logs the cause",
    async (status, code, error) => {
      const log = vi.spyOn(console, "error").mockImplementation(() => {});
      const failingApi = apiFor(failingRepository(error));

      for (const response of [
        await failingApi.listAccounts(),
        await failingApi.getAccount({ accountId: "acc-test" }),
        await failingApi.getUsage(usageQuery({})),
      ]) {
        const result = await read(response);
        expect(result).toMatchObject({
          status,
          cacheControl: "no-store",
          body: { ok: false, error: { code } },
        });
        expect(JSON.stringify(result.body)).not.toContain("secret-host");
      }
      expect(log).toHaveBeenCalledWith(expect.any(String), error);
    },
  );
});
