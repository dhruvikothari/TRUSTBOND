import { test, expect } from "@playwright/test";
import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
} from "viem";
import { trustBondABI } from "../lib/abi";
import { installAnvilWallet, switchTestWallet } from "./wallet";
test("wallet changes, wrong chains and rejected signing never create a profile transaction", async ({
  page,
}) => {
  await installAnvilWallet(page);
  const rpc = createPublicClient({ transport: http("http://127.0.0.1:8545") });
  const accounts = await createWalletClient({
    transport: http("http://127.0.0.1:8545"),
  }).getAddresses();
  const contract = {
    address: process.env.NEXT_PUBLIC_ANVIL_CONTRACT_ADDRESS as Address,
    abi: trustBondABI,
  };
  const before = await rpc.getTransactionCount({ address: accounts[3] });
  await page.goto("/providers/me");
  await page
    .getByRole("button", { name: "Connect wallet", exact: true })
    .click();
  await switchTestWallet(page, 3, accounts[3]);
  const prepare = async () => {
    for (const [label, value] of [
      ["Display name", "Guard test"],
      ["Service category", "Research"],
      ["Profile description", "Public profile for rejected-signing checks."],
      ["Capabilities", "Summaries"],
      ["Response time", "One day"],
    ])
      await page.getByLabel(label, { exact: true }).fill(value);
    await page
      .getByRole("button", { name: "Register profile", exact: true })
      .click();
  };
  await prepare();
  await switchTestWallet(page, 4, accounts[4]);
  await page
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: "wallet account changed" }),
  ).toBeVisible();
  expect(
    (
      await rpc.readContract({
        ...contract,
        functionName: "getProvider",
        args: [accounts[4]],
      })
    ).registered,
  ).toBe(false);
  await switchTestWallet(page, 3, accounts[3]);
  await page.evaluate(() => {
    (
      window as unknown as { selectTestChain: (chain: string) => void }
    ).selectTestChain("0xaa36a7");
  });
  await expect(
    page.getByRole("button", { name: "Switch to Anvil local demo" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Register profile", exact: true }),
  ).toHaveCount(0);
  await page
    .getByRole("button", { name: "Switch to Anvil local demo" })
    .click();
  await prepare();
  await page.evaluate(() =>
    sessionStorage.setItem("trustbond-reject-next", "1"),
  );
  await page
    .getByRole("button", { name: "Confirm transaction", exact: true })
    .click();
  await expect(
    page.getByRole("alert").filter({ hasText: /rejected/i }),
  ).toBeVisible();
  expect(await rpc.getTransactionCount({ address: accounts[3] })).toBe(before);
  expect(
    (
      await rpc.readContract({
        ...contract,
        functionName: "getProvider",
        args: [accounts[3]],
      })
    ).registered,
  ).toBe(false);
  await expect(page.getByLabel("Display name", { exact: true })).toHaveValue(
    "Guard test",
  );
});
