import {
  dialog,
  expect,
  openCustomRange,
  overflow,
  preset,
  test,
} from "./support";

test("picks a range, reads the chart and sorts with the keyboard", async ({
  page,
}) => {
  await page.goto("/?from=2026-11-01&to=2026-11-30");
  const custom = page.getByRole("button", { name: "Custom", exact: true });

  await custom.focus();
  await page.keyboard.press("Enter");
  await expect(dialog(page)).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog(page)).toBeHidden();
  await expect(custom).toBeFocused();

  await page.keyboard.press("Enter");
  await dialog(page)
    .getByRole("button", { name: /, 9 November 2026/ })
    .focus();
  await page.keyboard.press("Enter");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("Enter");
  await dialog(page).getByRole("button", { name: "Apply" }).focus();
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/from=2026-11-09&to=2026-11-11/);

  await page.getByRole("application").focus();
  await page.keyboard.press("ArrowRight");
  await page.keyboard.press("ArrowRight");
  await expect(page.locator(".recharts-tooltip-wrapper")).toContainText(
    "No reading",
  );

  const days = page.getByRole("slider", { name: "Reading quality by day" });
  await days.focus();
  await page.keyboard.press("End");
  await expect(days).toHaveAttribute(
    "aria-valuetext",
    "11 Nov 2026: No reading",
  );

  await page.goto("/usage");
  const header = page.getByRole("button", { name: "Consumption" });
  await header.focus();
  await page.keyboard.press("Enter");
  await expect(
    page.getByRole("columnheader", { name: "Consumption" }),
  ).toHaveAttribute("aria-sort", "descending");
});

test("fits the range dialog on a narrow screen", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 740 });
  await page.goto("/usage");
  await openCustomRange(page);
  const box = await dialog(page).boundingBox();
  expect(box?.x).toBe(0);
  expect(box?.width).toBe(360);
  expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(740);
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

for (const [scheme, surface] of [
  ["light", "rgb(255, 255, 255)"],
  ["dark", "rgb(28, 31, 30)"],
] as const) {
  test(`draws the new controls in the ${scheme} theme`, async ({ page }) => {
    await page.emulateMedia({ colorScheme: scheme, reducedMotion: "reduce" });
    await page.goto("/usage");
    await expect(page.getByRole("group", { name: "Date range" })).toHaveCSS(
      "background-color",
      surface,
    );
    await expect(page.getByRole("button", { name: "Download CSV" })).toHaveCSS(
      "background-color",
      surface,
    );
    await openCustomRange(page);
    await expect(dialog(page)).toHaveCSS("background-color", surface);
    await expect(preset(page, 30)).toHaveAttribute("aria-pressed", "true");
  });
}
