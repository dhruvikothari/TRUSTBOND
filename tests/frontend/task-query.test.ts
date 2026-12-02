import { it, expect, vi } from "vitest";
const state = vi.hoisted(() => ({ version: 0 }));
vi.mock("@tanstack/react-query", () => ({
  useQuery: (options: Record<string, unknown>) => ({
    ...options,
    dataUpdatedAt: ++state.version,
  }),
}));
vi.mock("wagmi", () => ({
  useAccount: () => ({ address: "0x1111111111111111111111111111111111111111" }),
}));
import { useTask as taskQuery } from "../../lib/contract";
it("retains one task query identity across snapshot refreshes so action forms stay mounted", () => {
  const first = taskQuery(1n) as unknown as {
    queryKey: unknown[];
    refetchInterval: number;
  };
  const next = taskQuery(1n) as unknown as {
    queryKey: unknown[];
    refetchInterval: number;
  };
  expect(next.queryKey).toEqual(first.queryKey);
  expect(next.refetchInterval).toBe(6000);
});
