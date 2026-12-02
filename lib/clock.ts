export function estimateChainTime(
  chainTime: bigint,
  observedAt: number,
  now: number,
): bigint {
  return chainTime + BigInt(Math.max(0, Math.floor((now - observedAt) / 1000)));
}
export function boundaryPending(
  chainTime: bigint,
  estimatedTime: bigint,
  deadline: bigint,
): boolean {
  return deadline > 0n && estimatedTime > deadline && chainTime <= deadline;
}
export type BlockObservation = { block: bigint; observedAt: number };
export function observeBlock(
  previous: BlockObservation | undefined,
  block: bigint,
  receivedAt: number,
): BlockObservation {
  return previous?.block === block
    ? previous
    : { block, observedAt: receivedAt };
}
