import { readFile } from "node:fs/promises";
import { expect, overflow, preset, test } from "./support";

test("sorts, filters and pages through a year of readings", async ({
  page,
}) => {
  await page.goto("/usage");
  await preset(page, 365).click();
  await expect(page.getByText("1–15 of 365")).toBeVisible();
  const previous = page.getByRole("button", { name: "Previous page" });
  const next = page.getByRole("button", { name: "Next page" });
  const rows = page.getByRole("rowheader");
  await expect(previous).toBeDisabled();

  await page.getByLabel("Rows per page").selectOption("50");
  await next.click();
  await expect(page.getByText("51–100 of 365")).toBeVisible();

  await page.getByLabel("Reading quality").selectOption("missing");
  await expect(page.getByText("14 readings match")).toBeVisible();
  await expect(page.getByText("Page 1 of 1")).toBeVisible();
  await expect(next).toBeDisabled();
  await expect(rows).toHaveCount(14);

  await page.getByRole("button", { name: "Date" }).click();
  await expect(
    page.getByRole("columnheader", { name: "Date" }),
  ).toHaveAttribute("aria-sort", "ascending");
  await expect(rows.first()).toHaveText("14 Jan 2026");
  expect(await overflow(page)).toBeLessThanOrEqual(0);
});

test("downloads every matching row in the order shown", async ({ page }) => {
  await page.goto("/usage?from=2026-03-01&to=2026-03-31");
  await page.getByRole("button", { name: "Consumption" }).click();
  const downloading = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download CSV" }).click();
  const download = await downloading;

  expect(download.suggestedFilename()).toBe(
    "wattline-demo-WL-R-100201-2026-03-01_2026-03-31.csv",
  );
  const lines = (await readFile(await download.path(), "utf8")).split("\r\n");
  expect(lines[0]).toBe("Date,Consumption (kWh),Reading quality");
  expect(lines[1]).toBe("2026-03-28,13.031,Measured");
  expect(lines.at(-2)).toBe("2026-03-18,,No reading");
  // A header, 31 days and the closing line break.
  expect(lines).toHaveLength(33);
});
