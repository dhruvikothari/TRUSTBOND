import { beforeEach, describe, it, expect, vi } from "vitest";
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: unknown) => options,
}));
vi.mock("wagmi", () => ({
  useAccount: () => ({ address: "0x1111111111111111111111111111111111111111" }),
}));
vi.mock("../../lib/deployments", () => ({
  configuredChain: 31337,
  deployment: {
    address: "0x1111111111111111111111111111111111111111",
    rpc: "http://127.0.0.1:8545",
    deploymentBlock: 0n,
  },
  scanStart: (count: bigint, limit: bigint) =>
    count >= limit ? count - limit + 1n : 1n,
}));
vi.mock("../../lib/documents", () => ({
  readLocalDocument: () => ({
    status: "Metadata unavailable in this browser.",
  }),
}));
import {
  loadSnapshot,
  publicClient,
  useEvents as eventQuery,
  useProvider as providerQuery,
  useSnapshot as snapshotQuery,
  useTask as taskQuery,
} from "../../lib/contract";
const address = "0x1111111111111111111111111111111111111111";
type Query<T> = {
  queryFn: () => Promise<T>;
  enabled: boolean;
  queryKey: unknown[];
};
beforeEach(() => vi.restoreAllMocks());
describe("bounded RPC query integration", () => {
  it("bounds task and provider enumeration and preserves unavailable metadata", async () => {
    vi.spyOn(publicClient, "getBlock").mockResolvedValue({
      number: 10n,
      timestamp: 100n,
    } as never);
    const read = vi
      .spyOn(publicClient, "readContract")
      .mockImplementation(async (params) => {
        if (
          params.functionName === "taskCount" ||
          params.functionName === "providerCount"
        )
          return 101n as never;
        if (params.functionName === "credits") return 7n as never;
        if (params.functionName === "providerAt") return address as never;
        return {
          metadataURI: "local://missing",
          metadataHash: "0x00",
        } as never;
      });
    const result = await loadSnapshot(address);
    expect(result.tasks).toHaveLength(100);
    expect(result.tasks[0].id).toBe(2n);
    expect(result.tasks.at(-1)?.id).toBe(101n);
    expect(result.providers).toHaveLength(100);
    expect(result.credits).toBe(7n);
    expect(result.partial).toBe(true);
    expect(result.tasks[0].metadata).toBeUndefined();
    for (const [params] of read.mock.calls)
      expect(params.blockNumber).toBe(10n);
  });
  it("queries providers and tasks by exact account and ID", async () => {
    const read = vi
      .spyOn(publicClient, "readContract")
      .mockResolvedValue({
        metadataURI: "local://missing",
        metadataHash: "0x00",
      } as never);
    const provider = providerQuery(address) as unknown as Query<{
      address: string;
    }>;
    expect((await provider.queryFn()).address).toBe(address);
    const task = taskQuery(3n) as unknown as Query<{ id: bigint }>;
    expect((await task.queryFn()).id).toBe(3n);
    expect(read.mock.calls.at(-1)?.[0].args).toEqual([3n]);
    expect(
      (providerQuery(undefined) as unknown as Query<unknown>).enabled,
    ).toBe(false);
    expect((taskQuery(undefined) as unknown as Query<unknown>).enabled).toBe(
      false,
    );
    expect((snapshotQuery() as unknown as Query<unknown>).queryKey).toContain(
      address,
    );
  });
  it("chunks and bounds logs, gets real block times and marks partial history", async () => {
    vi.spyOn(publicClient, "getBlockNumber").mockResolvedValue(31000n);
    vi.spyOn(publicClient, "getBlock").mockResolvedValue({
      timestamp: 77n,
    } as never);
    const transaction = vi
      .spyOn(publicClient, "getTransaction")
      .mockResolvedValue({ from: address } as never);
    const logs = vi
      .spyOn(publicClient, "getContractEvents")
      .mockImplementation(async (params) =>
        params.fromBlock === 21000n
          ? ([
              {
                eventName: "ResultSubmitted",
                args: { taskId: 1n },
                transactionHash: "0x11",
                blockNumber: 1001n,
                logIndex: 0,
              },
              {
                eventName: "TaskStateChanged",
                args: { taskId: 1n, state: 2 },
                transactionHash: "0x11",
                blockNumber: 1001n,
                logIndex: 1,
              },
            ] as never)
          : ([] as never),
      );
    const query = eventQuery() as unknown as Query<{
      events: Array<{ timestamp: bigint; name: string }>;
      partial: boolean;
    }>;
    const result = await query.queryFn();
    expect(result.partial).toBe(true);
    expect(result.events[0]).toMatchObject({
      name: "TaskStateChanged",
      timestamp: 77n,
      actor: address,
    });
    expect(result.events[1]).toMatchObject({
      name: "ResultSubmitted",
      args: { taskId: 1n },
      actor: address,
    });
    expect(transaction).toHaveBeenCalledExactlyOnceWith({ hash: "0x11" });
    expect(logs).toHaveBeenCalledTimes(11);
    expect(logs.mock.calls[0][0].fromBlock).toBe(21000n);
    expect(logs.mock.calls.at(-1)?.[0].toBlock).toBe(31000n);
  });
});
