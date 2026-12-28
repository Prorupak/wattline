// @vitest-environment jsdom
import { runInThisContext } from "node:vm";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { startTransition } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { NavLinks } from "@/components/layout/nav-links";
import { THEME_SCRIPT, THEME_STORAGE_KEY } from "@/components/theme/theme";
import { ThemeToggle } from "@/components/theme/theme-toggle";
import { DashboardNavigationProvider } from "@/components/navigation/dashboard-navigation";
import { AccountSelector } from "@/features/accounts/components/account-selector";

const navigation = vi.hoisted(() => ({
  push: vi.fn(),
  pathname: "/usage",
  search: "",
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: navigation.push }),
  usePathname: () => navigation.pathname,
  useSearchParams: () => new URLSearchParams(navigation.search),
}));

const ACCOUNTS = [
  { id: "acc-residential-01", name: "Rowan Cottage", type: "residential" },
  { id: "acc-commercial-01", name: "Tern Street", type: "commercial" },
] as const;

beforeEach(() => {
  navigation.search = "";
  navigation.push.mockReset();
  window.localStorage.clear();
  delete document.documentElement.dataset.theme;
});
afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

describe("AccountSelector", () => {
  it("shows the first account when the address names none", () => {
    render(<AccountSelector accounts={ACCOUNTS} />, {
      wrapper: DashboardNavigationProvider,
    });
    expect(screen.getByRole("combobox", { name: "Account" })).toHaveProperty(
      "value",
      "acc-residential-01",
    );
  });

  it("moves to the chosen account and stays on the same page", async () => {
    navigation.search = "from=2026-03-01&to=2026-03-31";
    render(<AccountSelector accounts={ACCOUNTS} />, {
      wrapper: DashboardNavigationProvider,
    });

    await userEvent.selectOptions(
      screen.getByRole("combobox", { name: "Account" }),
      "acc-commercial-01",
    );

    expect(navigation.push).toHaveBeenCalledWith(
      "/usage?account=acc-commercial-01&from=2026-03-01&to=2026-03-31",
      { scroll: false },
    );
  });

  it("keeps the chosen account while the navigation is pending", async () => {
    let arrive = () => {};
    navigation.push.mockImplementation(() => {
      startTransition(() => new Promise<void>((done) => (arrive = done)));
    });
    render(<AccountSelector accounts={ACCOUNTS} />, {
      wrapper: DashboardNavigationProvider,
    });
    const select = screen.getByRole("combobox", { name: "Account" });

    await userEvent.selectOptions(select, "acc-commercial-01");

    expect(select).toHaveProperty("value", "acc-commercial-01");
    await act(() => {
      arrive();
      return Promise.resolve();
    });
  });

  it("does not claim an account that does not exist", () => {
    navigation.search = "account=acc-unknown";
    render(<AccountSelector accounts={ACCOUNTS} />, {
      wrapper: DashboardNavigationProvider,
    });
    expect(screen.getByRole("combobox", { name: "Account" })).toHaveProperty(
      "value",
      "",
    );
  });
});

describe("NavLinks", () => {
  it("marks the current page and keeps the selected account", () => {
    navigation.search = "account=acc-commercial-01";
    render(<NavLinks variant="sidebar" />, {
      wrapper: DashboardNavigationProvider,
    });

    const current = screen.getByRole("link", { name: "Usage history" });
    expect(current.getAttribute("aria-current")).toBe("page");
    expect(
      screen.getByRole("link", { name: "Overview" }).getAttribute("href"),
    ).toBe("/?account=acc-commercial-01");
    expect(screen.getAllByRole("link")).toHaveLength(3);
  });
});

describe("theme", () => {
  it("applies and remembers a choice, and system clears it", async () => {
    render(<ThemeToggle />);
    expect(screen.getByRole("radio", { name: "System" })).toHaveProperty(
      "checked",
      true,
    );

    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));
    expect(document.documentElement.dataset.theme).toBe("dark");
    expect(window.localStorage.getItem(THEME_STORAGE_KEY)).toBe("dark");

    await userEvent.click(screen.getByRole("radio", { name: "System" }));
    expect(document.documentElement.dataset.theme).toBeUndefined();
    expect(screen.getByRole("radio", { name: "System" })).toHaveProperty(
      "checked",
      true,
    );
  });

  it("shows the choice even when it cannot be saved", async () => {
    vi.spyOn(Storage.prototype, "setItem").mockImplementation(() => {
      throw new DOMException("full", "QuotaExceededError");
    });
    render(<ThemeToggle />);

    await userEvent.click(screen.getByRole("radio", { name: "Dark" }));

    expect(screen.getByRole("radio", { name: "Dark" })).toHaveProperty(
      "checked",
      true,
    );
  });

  it.each([
    ["dark", "dark"],
    ["light", "light"],
    ["system", undefined],
    ["nonsense", undefined],
  ])("the boot script turns a saved %s into %s", (stored, expected) => {
    window.localStorage.setItem(THEME_STORAGE_KEY, stored);
    runInThisContext(THEME_SCRIPT);
    expect(document.documentElement.dataset.theme).toBe(expected);
  });
});
