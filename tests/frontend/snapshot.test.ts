import { describe, it, expect, vi } from "vitest";
vi.mock("../../lib/deployments", () => ({
  configuredChain: 31337,
  deployment: {
    address: "0x1111111111111111111111111111111111111111",
    rpc: "http://127.0.0.1:8545",
  },
  scanStart: () => 1n,
}));
import { loadSnapshot, publicClient } from "../../lib/contract";
describe("same-block snapshots", () => {
  it("pins counts and credits to the captured block before enumerating", async () => {
    vi.spyOn(publicClient, "getBlock").mockResolvedValue({
      number: 7n,
      timestamp: 100n,
    } as never);
    const read = vi
      .spyOn(publicClient, "readContract")
      .mockImplementation(async (params) => {
        if (params.functionName === "getProvider")
          return { registered: false } as never;
        if (params.blockNumber !== 7n)
          throw new Error("Unpinned count observed a new task at block 8.");
        return 0n as never;
      });
    const result = await loadSnapshot(
      "0x1111111111111111111111111111111111111111",
    );
    expect(result.block).toBe(7n);
    expect(result.tasks).toEqual([]);
    for (const [params] of read.mock.calls) expect(params.blockNumber).toBe(7n);
    vi.restoreAllMocks();
  });
});
