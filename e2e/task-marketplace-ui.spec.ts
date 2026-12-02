import { test, expect } from "@playwright/test";

test("advanced filters are Tab reachable and filter summary can be cleared", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/tasks");

  const disclosure = page.locator("summary");
  let disclosureFocused = false;
  for (let i = 0; i < 24; i += 1) {
    await page.keyboard.press("Tab");
    disclosureFocused = await disclosure.evaluate(
      (element) => element === document.activeElement,
    );
    if (disclosureFocused) break;
  }
  expect(disclosureFocused).toBe(true);

  await page.keyboard.press("Enter");
  await expect(page.locator("details")).toHaveAttribute("open", "");
  await expect(page.getByLabel("Minimum payment (ETH)")).toBeVisible();

  const search = page.getByLabel("Search tasks");
  await search.fill("search-summary-check-92731");
  const filterSummary = page.locator('[aria-label="Current filters"]');
  await expect(filterSummary).toBeVisible();
  await expect(filterSummary).toContainText("search-summary-check-92731");

  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(search).toHaveValue("");
  await expect(filterSummary).toHaveCount(0);
});
