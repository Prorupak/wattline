import {
  account,
  dialog,
  expect,
  fillRange,
  nav,
  openCustomRange,
  overflow,
  preset,
  test,
} from "./support";

test("shows each preset, counted back from the end of the data", async ({
  page,
}) => {
  await page.goto("/");
  for (const [days, from, coverage] of [
    [7, "2026-11-24", "7 of 7"],
    [90, "2026-09-02", "of 90"],
    [365, "2025-12-01", "351 of 365"],
    [30, "2026-11-01", "29 of 30"],
  ] as const) {
    await preset(page, days).click();
    await expect(page).toHaveURL(new RegExp(`from=${from}&to=2026-11-30`));
    await expect(preset(page, days)).toHaveAttribute("aria-pressed", "true");
    await expect(
      page.getByText(new RegExp(`${coverage} days have a reading`)),
    ).toBeVisible();
  }
});

test("applies a range picked on the calendar", async ({ page }) => {
  await page.goto("/?account=acc-residential-01");
  await openCustomRange(page);
  await dialog(page)
    .getByRole("button", { name: /10 November 2026/ })
    .click();
  await dialog(page)
    .getByRole("button", { name: /14 November 2026/ })
    .click();
  await dialog(page).getByRole("button", { name: "Apply" }).click();

  await expect(page).toHaveURL(
    /account=acc-residential-01&from=2026-11-10&to=2026-11-14/,
  );
  await expect(page.getByText("4 of 5 days have a reading")).toBeVisible();
});

test("keeps the page unchanged until a valid range is applied", async ({
  page,
}) => {
  await page.goto("/");
  await openCustomRange(page);
  const alert = dialog(page).getByRole("alert");

  await fillRange(page, "2026-11-10", "2026-11-05");
  await expect(alert).toHaveText(
    "The end date must not be before the start date.",
  );
  await fillRange(page, "2026-11-10", "2026-12-05");
  await expect(alert).toContainText("Choose dates from 1 Dec 2025");
  await fillRange(page, "2026-11-10", "");
  await expect(alert).toHaveText("Choose both a start date and an end date.");

  await dialog(page).getByRole("button", { name: "Cancel" }).click();
  await expect(dialog(page)).toBeHidden();
  await expect(page).not.toHaveURL(/from=/);
});

test("restores a shared address, and moves back and forward", async ({
  page,
}) => {
  await page.goto("/?account=acc-commercial-01&from=2026-11-01&to=2026-11-30");
  await page.reload();
  await expect(page.getByText("£1,148.80")).toBeVisible();
  await expect(account(page)).toHaveValue("acc-commercial-01");
  await expect(preset(page, 30)).toHaveAttribute("aria-pressed", "true");

  await preset(page, 7).click();
  await expect(page.getByText("7 of 7 days have a reading")).toBeVisible();
  await page.goBack();
  await expect(preset(page, 30)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("£1,148.80")).toBeVisible();
  await page.goForward();
  await expect(preset(page, 7)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("7 of 7 days have a reading")).toBeVisible();
});

test("keeps the range between overview and history", async ({ page }) => {
  await page.goto("/");
  await preset(page, 90).click();
  await expect(page).toHaveURL(/from=2026-09-02/);

  await nav(page, /history/i).click();
  await expect(page).toHaveURL(/\/usage\?from=2026-09-02&to=2026-11-30/);
  await expect(preset(page, 90)).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText("1–15 of 90")).toBeVisible();

  await nav(page, /overview/i).click();
  await expect(preset(page, 90)).toHaveAttribute("aria-pressed", "true");
});

test("lets the latest choice win over a slower, older one", async ({
  page,
}) => {
  await page.goto("/");
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/from=2026-09-02/, async (route) => {
    await held;
    // The router may have given up on this request by now.
    await route.continue().catch(() => {});
  });

  await preset(page, 90).click();
  await expect(page.getByText(/^Updating to/)).toBeVisible();
  await expect(page.locator("[aria-busy=true][inert]")).toBeAttached();

  await preset(page, 7).click();
  release();

  await expect(page).toHaveURL(/from=2026-11-24/);
  await expect(page.getByText("7 of 7 days have a reading")).toBeVisible();
  await expect(page.getByText(/^Updating to/)).toBeHidden();
  await expect(preset(page, 7)).toHaveAttribute("aria-pressed", "true");
});

test("leads from the coverage strip to the same days as a table", async ({
  page,
}) => {
  await page.goto("/?from=2026-03-01&to=2026-03-31");
  await page
    .getByRole("link", { name: "List every day with its reading quality" })
    .click();
  await expect(page).toHaveURL(/\/usage\?from=2026-03-01&to=2026-03-31/);
  await expect(page.getByText("31 readings match")).toBeVisible();
});

test("keeps a loading choice when the page changes before it lands", async ({
  page,
}) => {
  await page.goto("/");
  let release = () => {};
  const held = new Promise<void>((resolve) => (release = resolve));
  await page.route(/acc-commercial-01/, async (route) => {
    await held;
    await route.continue().catch(() => {});
  });

  await account(page).selectOption("acc-commercial-01");
  await expect(page.getByText(/^Updating to/)).toBeVisible();
  await nav(page, /history/i).click();
  release();

  await expect(page).toHaveURL(/\/usage\?account=acc-commercial-01/);
  await expect(account(page)).toHaveValue("acc-commercial-01");
});

test("closes the date dialog when the browser goes back", async ({ page }) => {
  await page.goto("/?from=2026-06-01&to=2026-06-10");
  await preset(page, 90).click();
  await expect(page).toHaveURL(/from=2026-09-02/);
  await openCustomRange(page);
  await page.goBack();
  await expect(page).toHaveURL(/from=2026-06-01/);
  await expect(dialog(page)).toBeHidden();
});

test("fits the history table on the narrowest phones", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of [
    "/",
    "/usage",
    "/usage?account=acc-commercial-01",
    "/account",
  ]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    expect(await overflow(page), path).toBeLessThanOrEqual(0);
  }
});

test("does not announce the last day of the data as today", async ({
  page,
}) => {
  await page.goto("/");
  await openCustomRange(page);
  await expect(
    dialog(page).getByRole("button", { name: /30 November 2026/ }),
  ).toBeVisible();
  await expect(
    dialog(page).getByRole("button", { name: /^Today/ }),
  ).toHaveCount(0);
});
