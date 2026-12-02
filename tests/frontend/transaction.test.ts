import { describe, it, expect, vi } from "vitest";
import type {
  Hex,
  TransactionReceipt,
  WaitForTransactionReceiptParameters,
} from "viem";
import {
  assertSigningAccount,
  waitForActionReceipt,
} from "../../lib/transaction";
const hash = `0x${"1".repeat(64)}` as Hex,
  replacement = `0x${"2".repeat(64)}` as Hex;
const receipt = {
  status: "success",
  transactionHash: hash,
} as TransactionReceipt;
describe("confirmation identity and receipt integrity", () => {
  it("rejects a changed or disconnected signing account", () => {
    expect(() => assertSigningAccount("0x1", "0x2")).toThrow(/changed/);
    expect(() => assertSigningAccount("0x1", undefined)).toThrow();
    expect(() => assertSigningAccount("0xAb", "0xab")).not.toThrow();
  });
  it("accepts an original successful receipt", async () => {
    const onHash = vi.fn();
    expect(await waitForActionReceipt(async () => receipt, hash, onHash)).toBe(
      receipt,
    );
  });
  it("rejects a reverted receipt", async () => {
    await expect(
      waitForActionReceipt(
        async () => ({ ...receipt, status: "reverted" }),
        hash,
        vi.fn(),
      ),
    ).rejects.toThrow(/reverted/);
  });
  it.each(["cancelled", "replaced"] as const)(
    "never confirms original action after %s",
    async (reason) => {
      const confirmed = vi.fn(),
        onHash = vi.fn();
      const wait = async (params: WaitForTransactionReceiptParameters) => {
        params.onReplaced?.({
          reason,
          transactionReceipt: { ...receipt, transactionHash: replacement },
        } as never);
        return { ...receipt, transactionHash: replacement };
      };
      await expect(
        waitForActionReceipt(wait, hash, onHash).then(confirmed),
      ).rejects.toThrow(reason === "cancelled" ? /cancelled/ : /replaced/);
      expect(confirmed).not.toHaveBeenCalled();
      expect(onHash).toHaveBeenCalledWith(replacement);
    },
  );
  it("confirms a repriced action and exposes its final hash", async () => {
    const onHash = vi.fn();
    const wait = async (params: WaitForTransactionReceiptParameters) => {
      params.onReplaced?.({
        reason: "repriced",
        transactionReceipt: { ...receipt, transactionHash: replacement },
      } as never);
      return { ...receipt, transactionHash: replacement };
    };
    expect(
      (await waitForActionReceipt(wait, hash, onHash)).transactionHash,
    ).toBe(replacement);
    expect(onHash).toHaveBeenCalledWith(replacement);
  });
});
