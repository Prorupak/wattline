// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { DashboardNavigationProvider } from "@/components/navigation/dashboard-navigation";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AccountDetails } from "@/features/accounts/components/account-details";
import { loadAccount } from "@/features/accounts/load-account";
import { UsageHistory } from "@/features/energy-usage/components/history/usage-history";
import { commercialAccount } from "@/mocks/fixtures/accounts";
import { residentialReport, service } from "../support/reports";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const wrapper = { wrapper: DashboardNavigationProvider };

afterEach(cleanup);

function rowFor(date: string) {
  const row = screen.getByText(date).closest("tr");
  if (row === null) throw new Error(`No row for ${date}`);
  return within(row);
}

describe("UsageHistory", () => {
  it("shows a recorded zero as zero and a gap as no reading", async () => {
    render(
      <UsageHistory
        report={await residentialReport("2026-07-08", "2026-07-10")}
      />,
      wrapper,
    );
    expect(rowFor("9 Jul 2026").getByText("0 kWh")).toBeDefined();
    cleanup();

    render(
      <UsageHistory
        report={await residentialReport("2026-11-10", "2026-11-12")}
      />,
      wrapper,
    );
    const gap = rowFor("11 Nov 2026");
    expect(gap.getByText("No reading")).toBeDefined();
    expect(gap.getByText("Not available")).toBeDefined();
    expect(gap.queryByText(/kWh/)).toBeNull();
  });

  it("lists every day, newest first, under named columns", async () => {
    render(
      <UsageHistory
        report={await residentialReport("2026-11-01", "2026-11-30")}
      />,
      wrapper,
    );
    const table = screen.getByRole("table");
    expect(
      within(table)
        .getAllByRole("columnheader")
        .map((header) => header.textContent),
    ).toEqual(["Date", "Consumption", "Reading quality"]);
    const rows = within(table).getAllByRole("rowheader");
    expect(rows).toHaveLength(30);
    expect(rows[0]?.textContent).toBe("30 Nov 2026");
  });
});

describe("account information", () => {
  it("shows the selected account's own data", () => {
    render(<AccountDetails account={commercialAccount} />);
    expect(screen.getByText("WL-C-200301")).toBeDefined();
    expect(screen.getByText("£0.240 per kWh")).toBeDefined();
    expect(screen.getByText("365 days")).toBeDefined();
    expect(screen.getByText("Fictional demonstration data")).toBeDefined();
  });

  it.each([
    [{}, "success"],
    [{ account: "acc-commercial-01", from: "nonsense" }, "success"],
    [{ account: "acc-nobody" }, "not-found"],
    [{ account: "NOPE" }, "validation-failure"],
  ])("maps %o to %s", async (params, status) => {
    expect((await loadAccount(service, params)).status).toBe(status);
  });
});
