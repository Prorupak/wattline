import { describe, expect, it } from "vitest";
import {
  dashboardHref,
  parseDashboardParams,
} from "@/features/accounts/dashboard-params";

describe("parseDashboardParams", () => {
  it("defaults to the first account and the latest 30 days", () => {
    expect(parseDashboardParams({})).toEqual({
      ok: true,
      value: { accountId: null, selection: { kind: "preset", days: 30 } },
    });
  });

  it("reads an account and a custom range", () => {
    expect(
      parseDashboardParams({
        account: "acc-commercial-01",
        from: "2026-03-01",
        to: "2026-03-31",
      }),
    ).toEqual({
      ok: true,
      value: {
        accountId: "acc-commercial-01",
        selection: {
          kind: "custom",
          range: { from: "2026-03-01", to: "2026-03-31" },
        },
      },
    });
  });

  it.each([
    ["a half range", { from: "2026-03-01" }],
    ["a reversed range", { from: "2026-03-31", to: "2026-03-01" }],
    ["an impossible date", { from: "2026-02-30", to: "2026-03-01" }],
    ["a malformed account", { account: "../etc" }],
    ["a repeated account", { account: ["a", "b"] }],
  ])("rejects %s", (_name, params) => {
    expect(parseDashboardParams(params).ok).toBe(false);
  });
});

describe("range messages", () => {
  it.each([
    [{ from: "2026-03-01" }, /both a from and a to date/],
    [{ from: "2026-02-30", to: "2026-03-01" }, /real calendar dates/],
    [{ from: "2026-03-31", to: "2026-03-01" }, /must not be before/],
  ])("explains what is wrong with %o", (params, message) => {
    const result = parseDashboardParams(params);
    expect(result).toEqual({
      ok: false,
      error: [expect.stringMatching(message)],
    });
  });
});

describe("dashboardHref", () => {
  const current = new URLSearchParams(
    "account=acc-residential-01&from=2026-03-01&to=2026-03-31&utm=x",
  );

  it("carries the account and range to another page", () => {
    expect(dashboardHref("/usage", current)).toBe(
      "/usage?account=acc-residential-01&from=2026-03-01&to=2026-03-31",
    );
  });

  it("switches the account and keeps the range", () => {
    expect(dashboardHref("/", current, { account: "acc-commercial-01" })).toBe(
      "/?account=acc-commercial-01&from=2026-03-01&to=2026-03-31",
    );
  });

  it("replaces the range and keeps the account", () => {
    expect(
      dashboardHref("/", current, { from: "2026-11-01", to: "2026-11-30" }),
    ).toBe("/?account=acc-residential-01&from=2026-11-01&to=2026-11-30");
  });

  it("adds no query when there is no context", () => {
    expect(dashboardHref("/account", new URLSearchParams())).toBe("/account");
  });
});
