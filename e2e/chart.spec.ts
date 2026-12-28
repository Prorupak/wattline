import { expect, overflow, test } from "./support";

test("draws bars that fill the chart", async ({ page }) => {
  await page.goto("/?from=2025-12-01&to=2026-11-30");
  const chart = page.getByRole("application");
  const bars = chart.locator(".recharts-bar-rectangle path");
  await expect(bars).toHaveCount(12);

  const chartWidth = (await chart.boundingBox())?.width ?? 0;
  const panelWidth =
    (
      await page
        .getByRole("region", { name: "Monthly consumption" })
        .boundingBox()
    )?.width ?? 0;
  expect(chartWidth).toBeGreaterThan(panelWidth * 0.8);
  expect((await bars.last().boundingBox())?.width).toBeGreaterThan(5);
});

test("never widens a narrow screen, even on the first frame", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.addInitScript(() => {
    const worst = () => {
      const root = document.documentElement;
      if (root && root.scrollWidth > window.innerWidth) {
        root.dataset.overflowed = "yes";
      }
      requestAnimationFrame(worst);
    };
    requestAnimationFrame(worst);
  });
  await page.goto("/");
  await expect(page.getByRole("application")).toBeVisible();
  await expect(page.locator("html")).not.toHaveAttribute("data-overflowed");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});
