import type {
  Hex,
  TransactionReceipt,
  WaitForTransactionReceiptParameters,
} from "viem";
export function assertSigningAccount(
  origin: string | undefined,
  current: string | undefined,
) {
  if (!origin || !current || origin.toLowerCase() !== current.toLowerCase())
    throw new Error(
      "The wallet account changed. Review this action again with the intended wallet.",
    );
}
export async function waitForActionReceipt(
  wait: (
    parameters: WaitForTransactionReceiptParameters,
  ) => Promise<TransactionReceipt>,
  hash: Hex,
  onHash: (hash: Hex) => void,
) {
  let replaced: "cancelled" | "replaced" | undefined;
  const receipt = await wait({
    hash,
    onReplaced: (replacement) => {
      onHash(replacement.transactionReceipt.transactionHash);
      if (replacement.reason !== "repriced") replaced = replacement.reason;
    },
  });
  if (replaced)
    throw new Error(
      `The original action was ${replaced} in the wallet. It was not confirmed.`,
    );
  if (receipt.status !== "success")
    throw new Error("The transaction reverted. No success was recorded.");
  return receipt;
}
