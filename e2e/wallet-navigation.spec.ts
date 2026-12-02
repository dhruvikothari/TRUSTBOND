import { test, expect } from "@playwright/test";
import { installAnvilWallet, switchTestWallet } from "./wallet";
test("selected injected wallet persists across a full navigation", async ({
  page,
}) => {
  await installAnvilWallet(page);
  await page.goto("/providers/me");
  await page
    .getByRole("button", { name: "Connect wallet", exact: true })
    .click();
  await switchTestWallet(page, 1, "0x70997970");
  await page.goto("/tasks/new");
  await expect(
    page.getByRole("banner").getByTitle(/0x70997970/i),
  ).toBeVisible();
});
