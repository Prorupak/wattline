// @vitest-environment jsdom
import { cleanup, render, screen, within } from "@testing-library/react";
import { DashboardNavigationProvider } from "@/components/navigation/dashboard-navigation";
import { afterEach, beforeAll, describe, expect, it, vi } from "vitest";
import { DataQuality } from "@/features/energy-usage/components/summary/data-quality";
import { Overview } from "@/features/energy-usage/components/overview/overview";
import { OverviewSkeleton } from "@/features/energy-usage/components/overview/overview-skeleton";
import { UnavailableNotice } from "@/features/energy-usage/components/usage-states";
import { residentialReport } from "../support/reports";

beforeAll(() => {
  vi.stubGlobal(
    "ResizeObserver",
    class {
      observe() {}
      unobserve() {}
      disconnect() {}
    },
  );
});
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const wrapper = { wrapper: DashboardNavigationProvider };

afterEach(cleanup);

async function renderOverview(from: string, to: string) {
  render(
    <Overview
      report={await residentialReport(from, to)}
      historyHref="/usage"
    />,
    wrapper,
  );
}

describe("Overview", () => {
  it("labels the cost as an estimate and says the total is partial", async () => {
    await renderOverview("2026-11-01", "2026-11-30");

    expect(screen.getByText("Estimated cost")).toBeDefined();
    expect(screen.getByText(/not a bill/)).toBeDefined();
    expect(screen.getByText("£95.48")).toBeDefined();
    expect(screen.getByRole("status").textContent).toContain(
      "cover 29 of 30 days",
    );
  });

  it("lists the last seven days with their quality in words", async () => {
    await renderOverview("2026-11-07", "2026-11-13");

    const table = screen.getByRole("table");
    expect(within(table).getAllByRole("row")).toHaveLength(8);
    expect(within(table).getAllByText("Estimated")).toHaveLength(2);
    expect(within(table).getByText("No reading")).toBeDefined();
    expect(within(table).queryByText("0 kWh")).toBeNull();
  });

  it("shows no metrics at all for a period without readings", async () => {
    await renderOverview("2026-03-10", "2026-03-16");

    expect(screen.getByText("No readings for this period")).toBeDefined();
    expect(screen.queryByText("Total consumption")).toBeNull();
    expect(screen.queryByText("Estimated cost")).toBeNull();
    expect(screen.getByText("0 of 7 days have a reading")).toBeDefined();
    expect(screen.queryByText(/Totals are partial/)).toBeNull();
  });

  it("announces that data is loading", () => {
    render(<OverviewSkeleton />);
    expect(screen.getByRole("status").textContent).toBe("Loading usage data");
  });
});

describe("DataQuality", () => {
  it("does not lose a tenth to floating point", async () => {
    const report = await residentialReport("2026-11-01", "2026-11-30");
    render(
      <DataQuality
        days={report.days}
        summary={{
          ...report.summary,
          availableDays: 57,
          expectedDays: 100,
          coveragePercent: (57 / 100) * 100,
        }}
      />,
    );
    expect(screen.getByText("57%")).toBeDefined();
  });
});

describe("UnavailableNotice", () => {
  it.each([
    ["/", "Show the latest 30 days"],
    ["/account", "Show the default account"],
  ])("offers a way back from a bad address on %s", (pathname, label) => {
    render(
      <UnavailableNotice
        state={{ status: "validation-failure", messages: ["Bad."] }}
        pathname={pathname}
      />,
    );
    expect(screen.getByRole("link", { name: label })).toBeDefined();
  });

  it("offers a retry only when one can be run", () => {
    const { rerender } = render(
      <UnavailableNotice state={{ status: "provider-failure" }} pathname="/" />,
    );
    expect(screen.queryByRole("button")).toBeNull();

    const onRetry = vi.fn();
    rerender(
      <UnavailableNotice
        state={{ status: "provider-failure" }}
        pathname="/"
        onRetry={onRetry}
      />,
    );
    screen.getByRole("button", { name: "Try again" }).click();
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
