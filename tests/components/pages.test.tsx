// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { DashboardNavigationProvider } from "@/components/navigation/dashboard-navigation";
import type { ReactNode } from "react";
import { HistoryPreferencesProvider } from "@/features/energy-usage/components/history/history-preferences";
import { afterEach, describe, expect, it, vi } from "vitest";
import userEvent from "@testing-library/user-event";
import { AccountDetails } from "@/features/accounts/components/account-details";
import { loadAccount } from "@/features/accounts/load-account";
import { UsageHistory } from "@/features/energy-usage/components/history/usage-history";
import { commercialAccount } from "@/mocks/fixtures/accounts";
import { residentialReport, service } from "../support/reports";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

function Providers({ children }: { children: ReactNode }) {
  return (
    <DashboardNavigationProvider>
      <HistoryPreferencesProvider>{children}</HistoryPreferencesProvider>
    </DashboardNavigationProvider>
  );
}

const wrapper = { wrapper: Providers };

const download = vi.hoisted(() =>
  vi.fn<(fileName: string, csv: string) => void>(),
);
vi.mock("@/features/energy-usage/components/history/download-csv", () => ({
  downloadCsv: download,
}));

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

  it("shows the newest page first, under named columns", async () => {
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
    expect(rows).toHaveLength(15);
    expect(rows[0]?.textContent).toBe("30 Nov 2026");
  });
});

describe("history exploration", () => {
  const rows = () => screen.getAllByRole("rowheader");
  const select = (name: string, value: string) =>
    userEvent.selectOptions(screen.getByRole("combobox", { name }), value);
  const press = (name: string) =>
    userEvent.click(screen.getByRole("button", { name }));

  async function renderNovember() {
    return render(
      <UsageHistory
        report={await residentialReport("2026-11-01", "2026-11-30")}
      />,
      wrapper,
    );
  }

  it("pages through every match and disables the ends", async () => {
    await renderNovember();
    const previous = screen.getByRole("button", { name: "Previous page" });
    const next = screen.getByRole("button", { name: "Next page" });
    expect(previous).toHaveProperty("disabled", true);
    expect(screen.getByText("1–15 of 30")).toBeDefined();

    await userEvent.click(next);
    expect(rows()[0]?.textContent).toBe("15 Nov 2026");
    expect(screen.getByText("16–30 of 30")).toBeDefined();
    expect(next).toHaveProperty("disabled", true);
  });

  it("returns to the first page when the filter changes", async () => {
    await renderNovember();
    await press("Next page");
    await select("Reading quality", "estimated");

    expect(screen.getByText("2 readings match")).toBeDefined();
    expect(rows().map((row) => row.textContent)).toEqual([
      "13 Nov 2026",
      "12 Nov 2026",
    ]);
    expect(screen.getByText("Page 1 of 1")).toBeDefined();
  });

  it("marks the sorted column and its direction", async () => {
    await renderNovember();
    const header = () =>
      screen.getByRole("columnheader", { name: "Consumption" });
    expect(header().getAttribute("aria-sort")).toBeNull();

    await press("Consumption");
    expect(header().getAttribute("aria-sort")).toBe("descending");
    expect(rows()[0]?.textContent).toBe("21 Nov 2026");

    await press("Consumption");
    expect(header().getAttribute("aria-sort")).toBe("ascending");
  });

  it("exports every match in the order shown, not just this page", async () => {
    await renderNovember();
    await press("Consumption");
    await select("Reading quality", "measured");
    await press("Next page");
    await press("Download CSV");

    const [fileName, csv] = download.mock.calls[0] ?? [];
    expect(fileName).toBe(
      "wattline-demo-WL-R-100201-2026-11-01_2026-11-30.csv",
    );
    const lines = csv?.split("\r\n").filter(Boolean) ?? [];
    // 30 days less 2 estimated and 1 without a reading, plus the header.
    expect(lines).toHaveLength(28);
    expect(lines[1]).toMatch(/^2026-11-21,13\.\d+,Measured$/);
  });

  it("says so when the filter matches nothing", async () => {
    render(
      <UsageHistory
        report={await residentialReport("2026-07-08", "2026-07-10")}
      />,
      wrapper,
    );
    await select("Reading quality", "missing");

    expect(screen.getByText("0 readings match")).toBeDefined();
    expect(screen.getByText(/No days in this period/)).toBeDefined();
    expect(screen.queryByRole("table")).toBeNull();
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
