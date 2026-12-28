import type { Page } from "@playwright/test";
import { account, expect, overflow, test } from "./support";

const main = (page: Page) => page.getByRole("navigation", { name: "Main" });

test("keeps the chosen account across the three pages", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("335.0")).toBeVisible();

  await account(page).selectOption("acc-commercial-01");
  await expect(page).toHaveURL(/account=acc-commercial-01/);
  await expect(page.getByText("£1,148.80")).toBeVisible();

  await main(page)
    .getByRole("link", { name: /history/i })
    .click();
  await expect(page).toHaveURL(/\/usage\?account=acc-commercial-01/);
  await expect(page.getByRole("table")).toContainText("207.7 kWh");

  await main(page)
    .getByRole("link", { name: /account/i })
    .click();
  await expect(page.getByText("WL-C-200301")).toBeVisible();
  await expect(account(page)).toHaveValue("acc-commercial-01");

  await main(page)
    .getByRole("link", { name: /overview/i })
    .click();
  await expect(page.getByText("£1,148.80")).toBeVisible();
});

test("remembers the theme after a reload", async ({ page }) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/account");
  await page.getByText("Dark", { exact: true }).locator("visible=true").click();
  await page.reload();

  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await expect(page.locator("body")).toHaveCSS(
    "background-color",
    "rgb(19, 21, 20)",
  );
});

test("shows the partial and empty March periods", async ({ page }) => {
  await page.goto("/?from=2026-03-01&to=2026-03-31");
  await expect(page.getByText("cover 21 of 31 days")).toBeVisible();

  await page.goto("/?from=2026-03-10&to=2026-03-16");
  await expect(page.getByText("No readings for this period")).toBeVisible();
  await expect(page.getByText("Total consumption")).toHaveCount(0);

  await page.getByRole("link", { name: "Show the latest 30 days" }).click();
  await expect(page.getByText("335.0")).toBeVisible();
});

test("never scrolls sideways on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 800 });
  for (const path of ["/", "/usage", "/account"]) {
    await page.goto(path);
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }
});

test("keeps each summary figure on one line beside the sidebar", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1024, height: 768 });
  await page.goto("/?account=acc-commercial-01&from=2025-12-01&to=2026-11-30");
  const figures = page
    .getByRole("region", { name: "Summary for this period" })
    .locator("dd:first-of-type");
  await expect(figures).toHaveCount(4);
  for (const figure of await figures.all()) {
    const lines = await figure.evaluate(
      (element) =>
        element.getBoundingClientRect().height /
        parseFloat(getComputedStyle(element).lineHeight),
    );
    expect(Math.round(lines)).toBe(1);
  }
});
