import { rm, writeFile } from "node:fs/promises";
import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { FAILURE_FLAG } from "./flag";

const PATH = "/?from=2026-11-01&to=2026-11-30";
const API =
  "/api/usage?accountId=acc-residential-01&from=2026-11-01&to=2026-11-30";

const breakWith = (mode: "provider" | "crash") => writeFile(FAILURE_FLAG, mode);
const recover = () => rm(FAILURE_FLAG, { force: true });

const retry = (page: Page) => page.getByRole("button", { name: "Try again" });
const total = (page: Page) => page.getByText("Total consumption");

test.beforeEach(recover);
test.afterAll(recover);

for (const [mode, title] of [
  ["provider", "Usage data did not load"],
  ["crash", "This page did not load"],
] as const) {
  test(`shows the ${mode} failure and recovers on retry`, async ({ page }) => {
    await breakWith(mode);
    await page.goto(PATH);
    await expect(page.getByText(title)).toBeVisible();
    await expect(page.locator("body")).not.toContainText("upstream-secret");
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map(({ id }) => id)).toEqual([]);

    // Still broken: the retry asks again and the notice stays.
    const answered = page.waitForResponse((response) =>
      response.url().startsWith(new URL("/", page.url()).href),
    );
    await retry(page).click();
    await (await answered).finished();
    await expect(retry(page)).toBeEnabled();
    await expect(page.getByText(title)).toBeVisible();

    await recover();
    await retry(page).focus();
    await page.keyboard.press("Enter");
    await expect(total(page)).toBeVisible();
    await expect(page.getByText(title)).toBeHidden();
  });
}

for (const [mode, status, code] of [
  ["provider", 502, "PROVIDER_FAILURE"],
  ["crash", 500, "INTERNAL_ERROR"],
] as const) {
  test(`hides the cause of a ${mode} failure from the API`, async ({
    request,
  }) => {
    await breakWith(mode);
    const failed = await request.get(API);
    expect(failed.status()).toBe(status);
    expect(await failed.text()).not.toContain("upstream-secret");
    expect(await failed.json()).toMatchObject({ error: { code } });

    await recover();
    expect((await request.get(API)).status()).toBe(200);
  });
}
