import type { Page } from "@playwright/test";
import { account, dialog, expect, nav, preset, test } from "./support";

const HOME = "from=2026-11-01&to=2026-11-30";

/** True when the focused control, or what stands in for it, is outlined. */
const focusIsVisible = (page: Page) =>
  page.evaluate(() => {
    const active = document.activeElement;
    if (active === null || active === document.body) return true;
    const candidates = [
      active,
      active.closest("label"),
      active.nextElementSibling,
      ...active.querySelectorAll("*"),
    ];
    return candidates.some((element) => {
      if (element === null) return false;
      const { outlineStyle, outlineWidth, boxShadow } =
        getComputedStyle(element);
      return (
        (outlineStyle !== "none" && outlineWidth !== "0px") ||
        boxShadow !== "none"
      );
    });
  });

/** Safari leaves links out of the Tab order unless Option is held. */
const tabKey = (browserName: string) =>
  browserName === "webkit" ? "Alt+Tab" : "Tab";

async function tabTo(page: Page, key: string, matches: () => Promise<boolean>) {
  for (let presses = 0; presses < 80; presses += 1) {
    await page.keyboard.press(key);
    expect(await focusIsVisible(page)).toBe(true);
    if (await matches()) return;
  }
  throw new Error("Tab never reached the control");
}

test.beforeEach(({ isMobile }) => {
  test.skip(isMobile, "Keyboard order is checked on the desktop layout.");
});

test("skips to the content and moves between pages", async ({
  page,
  browserName,
}) => {
  const key = tabKey(browserName);
  await page.goto(`/?${HOME}`);
  await page.keyboard.press(key);
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/#main$/);

  await page.goto(`/?${HOME}`);
  const history = nav(page, /Usage history/);
  // The prerendered shell's links carry no range until the request streams in.
  await expect(history).toHaveAttribute("href", `/usage?${HOME}`);
  await tabTo(page, key, () =>
    history.evaluate((element) => element === document.activeElement),
  );
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/usage\?/);
  await expect(page).toHaveTitle("Usage history | Wattline");
});

test("shows focus on every stop of each page", async ({
  page,
  browserName,
}) => {
  const key = tabKey(browserName);
  for (const path of [`/?${HOME}`, `/usage?${HOME}`, "/account"]) {
    await page.goto(path);
    await expect(page.locator("main h1")).toBeVisible();
    await expect(account(page)).toBeVisible();
    for (let presses = 0; presses < 40; presses += 1) {
      await page.keyboard.press(key);
      expect(await focusIsVisible(page), `${path}, stop ${presses}`).toBe(true);
    }
  }
});

test("chooses a theme and a preset without a pointer", async ({ page }) => {
  await page.goto(`/?${HOME}`);
  const light = page.getByRole("radio", { name: "Light" });
  const system = page.getByRole("radio", { name: "System" });
  await system.focus();
  await page.keyboard.press("ArrowLeft");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
  await page.keyboard.press("ArrowLeft");
  await expect(light).toBeChecked();
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");

  await preset(page, 7).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/from=2026-11-24&to=2026-11-30/);
  await expect(preset(page, 7)).toHaveAttribute("aria-pressed", "true");
});

test("keeps focus inside the date dialog until it closes", async ({ page }) => {
  await page.goto(`/?${HOME}`);
  const custom = page.getByRole("button", { name: "Custom", exact: true });
  await custom.focus();
  await page.keyboard.press("Enter");
  for (const key of ["Tab", "Shift+Tab"]) {
    for (let presses = 0; presses < 20; presses += 1) {
      await page.keyboard.press(key);
      // A modal dialog may hand focus to the browser, never to the page.
      expect(
        await dialog(page).evaluate(
          (element) =>
            element.contains(document.activeElement) ||
            document.activeElement === document.body,
        ),
      ).toBe(true);
    }
  }
  await page.keyboard.press("Escape");
  await expect(custom).toBeFocused();
});

test("pages and downloads the history from the keyboard", async ({ page }) => {
  await page.goto(`/usage?${HOME}`);
  const next = page.getByRole("button", { name: "Next page" });
  await next.focus();
  await page.keyboard.press("Enter");
  await expect(page.getByText("16–30 of 30")).toBeVisible();

  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).focus();
  await page.keyboard.press("Enter");
  expect((await downloading).suggestedFilename()).toContain("wattline-demo-");
});
