import { test, expect } from "@playwright/test";
test("About header fits at 440px and keeps Menu visible", async ({ page }) => {
  await page.setViewportSize({ width: 440, height: 900 });
  await page.goto("/about");
  await expect(page.getByRole("button", { name: "Menu" })).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

test("About lifecycle text wraps without overflow at 200%", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto("/about");
  await page.locator(".about-lifecycle .flow").evaluate((element) => {
    element.style.fontSize = "200%";
  });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
});

for (const viewport of [
  { width: 1440, height: 1000 },
  { width: 390, height: 844 },
]) {
  test(`public navigation and setup are usable at ${viewport.width}px`, async ({
    page,
  }) => {
    await page.setViewportSize(viewport);
    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: "Good work starts with clear terms.",
      }),
    ).toBeVisible();
    await expect(
      page.getByText("Test ETH only", { exact: false }).first(),
    ).toBeVisible();
    await page
      .getByRole("link", { name: "Post a task", exact: true })
      .first()
      .click();
    await expect(
      page.getByRole("heading", { name: "Post a task" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Connect/ }).first(),
    ).toBeVisible();
    await page.goto("/about");
    await expect(page.getByText(/does not judge/)).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= window.innerWidth,
      ),
    ).toBe(true);
  });
}
