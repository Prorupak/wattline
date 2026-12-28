import AxeBuilder from "@axe-core/playwright";
import type { Page } from "@playwright/test";
import { expect, openCustomRange, test } from "./support";

const WCAG_TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

const HOME = "from=2026-11-01&to=2026-11-30";
const BUSINESS = `account=acc-commercial-01&${HOME}`;

const STATES = [
  { name: "overview", path: `/?${HOME}`, shows: "Total consumption" },
  { name: "business overview", path: `/?${BUSINESS}`, shows: "Peak day" },
  { name: "history", path: `/usage?${HOME}`, shows: "Daily readings" },
  {
    name: "business history",
    path: `/usage?${BUSINESS}`,
    shows: "Daily readings",
  },
  { name: "account", path: "/account", shows: "Tariff" },
  {
    name: "business account",
    path: "/account?account=acc-commercial-01",
    shows: "Tariff",
  },
  {
    name: "partial overview",
    path: "/?from=2026-03-01&to=2026-03-31",
    shows: "Some readings are missing",
  },
  {
    name: "empty overview",
    path: "/?from=2026-03-10&to=2026-03-16",
    shows: "No readings for this period",
  },
  {
    name: "empty history",
    path: "/usage?from=2026-03-10&to=2026-03-16",
    shows: "No readings for this period",
  },
  {
    name: "unreadable address",
    path: "/?from=nope",
    shows: "This address cannot be read",
  },
  {
    name: "outside coverage",
    path: "/?from=2027-01-01&to=2027-01-31",
    shows: "No data for these dates",
  },
  {
    name: "unknown account",
    path: "/?account=acc-unknown-99",
    shows: "Account not found",
  },
  {
    name: "unknown account on the account page",
    path: "/account?account=acc-unknown-99",
    shows: "Account not found",
  },
  { name: "unknown page", path: "/nowhere", shows: "could not be found" },
];

/** Lists each violation with the elements it names, so a failure is readable. */
export async function violations(page: Page) {
  const { violations } = await new AxeBuilder({ page })
    .withTags(WCAG_TAGS)
    .analyze();
  return violations.map(({ id, nodes }) => ({
    id,
    targets: nodes.map((node) => node.target.join(" ")),
  }));
}

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} theme`, () => {
    test.beforeEach(async ({ page }) => {
      await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    });

    for (const { name, path, shows } of STATES) {
      test(`has no axe violations: ${name}`, async ({ page }) => {
        await page.goto(path);
        await expect(page.getByText(shows).first()).toBeVisible();
        for (const summary of await page.locator("summary").all()) {
          await summary.click();
        }
        expect(await violations(page)).toEqual([]);
        await expect(page.getByRole("heading", { level: 1 })).toHaveCount(1);
      });
    }

    test("has no axe violations: date range dialog", async ({ page }) => {
      await page.goto(`/?${HOME}`);
      await openCustomRange(page);
      expect(await violations(page)).toEqual([]);
    });
  });
}
