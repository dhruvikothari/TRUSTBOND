import { it, expect } from "vitest";
import { estimateChainTime, boundaryPending } from "../../lib/clock";
it("advances display time using elapsed client seconds without reversing time", () => {
  expect(estimateChainTime(100n, 1000, 5500)).toBe(104n);
  expect(estimateChainTime(100n, 1000, 500)).toBe(100n);
});
it("marks elapsed deadlines as awaiting a chain block without changing the contract boundary", () => {
  expect(boundaryPending(100n, 104n, 102n)).toBe(true);
  expect(boundaryPending(102n, 102n, 102n)).toBe(false);
  expect(boundaryPending(103n, 104n, 102n)).toBe(false);
});
it("keeps the original observation time through repeated polls of an unchanged block", async () => {
  const { observeBlock } = await import("../../lib/clock");
  const first = observeBlock(undefined, 7n, 1000);
  const repeated = observeBlock(first, 7n, 7000);
  expect(repeated.observedAt).toBe(1000);
  expect(estimateChainTime(100n, repeated.observedAt, 10000)).toBe(109n);
  expect(observeBlock(repeated, 8n, 11000).observedAt).toBe(11000);
});
