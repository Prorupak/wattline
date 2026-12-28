import { expect, test as base, type Page } from "@playwright/test";

/** A test fails on any page error, including a hydration mismatch. */
export const test = base.extend({
  page: async ({ page }, provide) => {
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await provide(page);
    expect(errors).toEqual([]);
  },
});

export { expect };

/** Only one of the sidebar and the mobile bars is shown at a time. */
export const account = (page: Page) =>
  page.getByRole("combobox", { name: "Account" });
export const nav = (page: Page, name: RegExp) =>
  page.getByRole("navigation", { name: "Main" }).getByRole("link", { name });
export const preset = (page: Page, days: number) =>
  page.getByRole("button", { name: `Last ${days} days` });
export const dialog = (page: Page) =>
  page.getByRole("dialog", { name: "Custom date range" });

export async function openCustomRange(page: Page) {
  await page.getByRole("button", { name: "Custom", exact: true }).click();
  await expect(dialog(page)).toBeVisible();
}

export async function fillRange(page: Page, from: string, to: string) {
  await page.getByLabel("Start date").fill(from);
  await page.getByLabel("End date").fill(to);
  await dialog(page).getByRole("button", { name: "Apply" }).click();
}

export const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth);
