import React from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";

const view = vi.hoisted(() => ({ address: "" }));
vi.mock("react", async (importOriginal) => ({
  ...(await importOriginal<typeof import("react")>()),
  useState: (initial: Record<string, string>) => [
    { ...initial, address: view.address },
    vi.fn(),
  ],
}));
vi.mock("../../lib/deployments", () => ({
  configuredChain: 31337,
  deployment: { address: "0x1111111111111111111111111111111111111111" },
  configurationError: undefined,
}));
vi.mock("../../lib/contract", () => ({
  useSnapshot: () => ({ data: { tasks: [] } }),
  useEvents: () => ({
    isLoading: false,
    error: null,
    data: {
      partial: false,
      events: [
        {
          name: "ResultSubmitted",
          args: { taskId: 1n },
          actor: "0xaBc1111111111111111111111111111111111111",
          hash: "0x11",
          block: 1n,
          timestamp: 77n,
          index: 0,
        },
        {
          name: "TaskRated",
          args: { taskId: 2n, provider: "0xaBc1111111111111111111111111111111111111" },
          actor: "0x2222222222222222222222222222222222222222",
          hash: "0x22",
          block: 2n,
          timestamp: 78n,
          index: 0,
        },
      ],
    },
  }),
}));
import { Activity } from "../../components/history";

beforeEach(() => { view.address = ""; });
describe("Activity actor address", () => {
  it("includes sender-only events and excludes events whose argument merely mentions the actor", () => {
    view.address = "0xABC1111111111111111111111111111111111111";
    const html = renderToStaticMarkup(<Activity />);
    expect(html).toContain("Result Submitted");
    expect(html).not.toContain("Task Rated");
    expect(html).toContain("0xaBc1111111111111111111111111111111111111");
  });
  it("shows all actors without a filter and no matches for an unrelated actor", () => {
    const html = renderToStaticMarkup(<Activity />);
    expect(html).toContain("Result Submitted");
    expect(html).toContain("Task Rated");
    view.address = "0x9999999999999999999999999999999999999999";
    expect(renderToStaticMarkup(<Activity />)).toContain("No matching events");
  });
});
