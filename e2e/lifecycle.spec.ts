import { test, expect } from "@playwright/test";
import {
  createPublicClient,
  createWalletClient,
  http,
  type Address,
} from "viem";
import { installAnvilWallet, switchTestWallet } from "./wallet";
import { trustBondABI } from "../lib/abi";
// This test uses only Anvil's disposable unlocked accounts, never a stored signing key.
test("three wallets complete a disputed task and withdraw exact contract credits", async ({
  page,
}) => {
  test.setTimeout(120000);
  if (!process.env.E2E_ANVIL)
    throw new Error("Start and configure Anvil, then run with E2E_ANVIL=1.");
  await installAnvilWallet(page);
  const rpc = createPublicClient({ transport: http("http://127.0.0.1:8545") });
  const contract = {
    address: process.env.NEXT_PUBLIC_ANVIL_CONTRACT_ADDRESS as Address,
    abi: trustBondABI,
  };
  const accounts = await createWalletClient({
    transport: http("http://127.0.0.1:8545"),
  }).getAddresses();
  const existing = await rpc.readContract({
    ...contract,
    functionName: "getProvider",
    args: [accounts[0]],
  });
  if (existing.registered)
    throw new Error(
      "Lifecycle E2E requires a fresh disposable Anvil deployment. Account 0 is already registered; restart and redeploy explicitly.",
    );
  let selected = 0;
  const switchWallet = async (index: number) => {
    await switchTestWallet(page, index, accounts[index]);
    selected = index;
  };
  const confirm = async () => {
    await expect(
      page.getByRole("banner").getByTitle(new RegExp(accounts[selected], "i")),
    ).toBeVisible();
    await page
      .getByRole("button", { name: "Confirm transaction", exact: true })
      .click();
    const banner = page
      .getByRole("status")
      .filter({ hasText: "Transaction confirmed" });
    await expect(banner).toBeVisible({ timeout: 30000 });
    const hash = await banner.locator(".hash").textContent();
    const transaction = await rpc.getTransaction({
      hash: hash!.trim() as `0x${string}`,
    });
    expect(transaction.from.toLowerCase()).toBe(
      accounts[selected].toLowerCase(),
    );
  };
  await page.goto("/providers/me");
  await page
    .getByRole("button", { name: "Connect wallet", exact: true })
    .click();
  await page.getByLabel("Display name").fill("Research provider");
  await page.getByLabel("Service category").fill("Research");
  await page
    .getByLabel("Profile description")
    .fill("Summaries checked against stated criteria.");
  await page.getByLabel("Capabilities").fill("Summarization, fact checking");
  await page.getByLabel("Response time").fill("One day");
  await page
    .getByRole("button", { name: "Register profile", exact: true })
    .click();
  await confirm();
  await page.getByLabel("Bond amount (ETH)").fill("1");
  await page.getByRole("button", { name: "Deposit bond", exact: true }).click();
  await confirm();
  await switchWallet(1);
  await page.goto("/tasks/new");
  await expect(
    page.getByRole("banner").getByTitle(new RegExp(accounts[1], "i")),
  ).toBeVisible();
  await page
    .getByLabel("Task title")
    .fill("Summarize a public research abstract");
  await page.getByLabel("Category", { exact: true }).fill("Research");
  await page
    .getByLabel("Description", { exact: true })
    .fill("Produce a concise summary of the abstract.");
  await page
    .getByLabel("Acceptance checklist")
    .fill("Three concise bullets\nInclude limitations");
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByLabel("Payment (ETH)").fill("0.1");
  await page.getByLabel("Required bond (ETH)").fill("0.2");
  await page.getByLabel("Maximum forfeiture (ETH)").fill("0.02");
  await page.getByLabel("Reviewer address").fill(accounts[2]);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("button", { name: "Fund task", exact: true }).click();
  await confirm();
  await page
    .getByRole("link", { name: "View created task", exact: true })
    .click();
  await expect(page).toHaveURL(/\/tasks\/\d+$/);
  const detailURL = page.url();
  const id = BigInt(detailURL.split("/").pop()!);
  const funded = await rpc.readContract({
    ...contract,
    functionName: "getTask",
    args: [id],
  });
  expect(funded.client.toLowerCase()).toBe(accounts[1].toLowerCase());
  expect(funded.reviewer.toLowerCase()).toBe(accounts[2].toLowerCase());
  const beforeProvider = await rpc.readContract({
    ...contract,
    functionName: "credits",
    args: [accounts[0] as Address],
  });
  const beforeClient = await rpc.readContract({
    ...contract,
    functionName: "credits",
    args: [accounts[1] as Address],
  });
  await switchWallet(0);
  await page.getByRole("button", { name: "Accept task", exact: true }).click();
  await confirm();
  await page.getByLabel("Result reference").fill("https://example.com/result");
  await page.getByLabel("Result text to hash").fill("One. Two. Three.");
  await page
    .getByRole("button", { name: "Submit result", exact: true })
    .click();
  await confirm();
  expect(
    (
      await rpc.readContract({
        ...contract,
        functionName: "getTask",
        args: [id],
      })
    ).provider.toLowerCase(),
  ).toBe(accounts[0].toLowerCase());
  await expect(
    page.getByRole("button", { name: "Approve result", exact: true }),
  ).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Resolve dispute", exact: true }),
  ).toHaveCount(0);
  await switchWallet(1);
  await page
    .getByLabel("Dispute reason")
    .fill("The result omits the limitations criterion.");
  await page.getByRole("button", { name: "Open dispute", exact: true }).click();
  await confirm();
  await switchWallet(2);
  await page.getByLabel("Provider payment (%)").fill("60");
  await page.getByLabel("Bond forfeiture (ETH)").fill("0.01");
  await page
    .getByLabel("Decision rationale")
    .fill("Some criteria met; limitations are missing.");
  await page
    .getByRole("button", { name: "Resolve dispute", exact: true })
    .click();
  await confirm();
  const settled = await rpc.readContract({
    ...contract,
    functionName: "getTask",
    args: [id],
  });
  expect(settled.state).toBe(4);
  expect(settled.providerPayout).toBe(60000000000000000n);
  expect(settled.clientRefund).toBe(40000000000000000n);
  expect(settled.bondForfeited).toBe(10000000000000000n);
  expect(
    await rpc.readContract({
      ...contract,
      functionName: "credits",
      args: [accounts[0] as Address],
    }),
  ).toBe(beforeProvider + settled.providerPayout);
  expect(
    await rpc.readContract({
      ...contract,
      functionName: "credits",
      args: [accounts[1] as Address],
    }),
  ).toBe(beforeClient + settled.clientRefund + settled.bondForfeited);
  await expect(
    page.getByText("Settled", { exact: true }).first(),
  ).toBeVisible();
  for (const account of [0, 1]) {
    await switchWallet(account);
    await page
      .getByRole("button", { name: "Withdraw credits", exact: true })
      .click();
    await confirm();
  }
  for (const account of [0, 1])
    expect(
      await rpc.readContract({
        ...contract,
        functionName: "credits",
        args: [accounts[account] as Address],
      }),
    ).toBe(0n);
  await page.goto(detailURL);
  await page.getByLabel("Rating (1–5)").fill("4");
  await page.getByRole("button", { name: "Save rating", exact: true }).click();
  await confirm();
  const profile = await rpc.readContract({
    ...contract,
    functionName: "getProvider",
    args: [accounts[0]],
  });
  expect(profile.tasksCompleted).toBe(1n);
  expect(profile.disputesSplit).toBe(1n);
  expect(profile.ratingCount).toBe(1n);
  expect(profile.ratingSum).toBe(4n);
  await page.screenshot({
    path: ".scratch/trustbond-build/checkpoints/task-settled-desktop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.screenshot({
    path: ".scratch/trustbond-build/checkpoints/task-settled-mobile.png",
    fullPage: true,
  });
});
