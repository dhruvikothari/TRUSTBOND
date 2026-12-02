import { describe, expect, it } from "vitest";
import {
  amount,
  basisPoints,
  settlement,
  hashText,
  serializeDocument,
  safeURL,
  verifyDocument,
} from "../../lib/documents";
import { actionsFor } from "../../lib/permissions";
const client = "0x1111111111111111111111111111111111111111";
const provider = "0x2222222222222222222222222222222222222222";
const reviewer = "0x3333333333333333333333333333333333333333";
const task = {
  client,
  provider,
  reviewer,
  state: 0,
  acceptanceDeadline: 100n,
  workDeadline: 200n,
  reviewDeadline: 300n,
  disputeOpenedAt: 400n,
  bondRequirement: 5n,
  rating: 0,
};
describe("exact amounts and byte commitments", () => {
  it("parses one wei without floating point", () =>
    expect(amount("0.000000000000000001")).toBe(1n));
  it.each(["-1", "1e3", "1.0000000000000000001", "abc", ""])(
    "rejects invalid ETH %s",
    (v) => expect(() => amount(v)).toThrow(),
  );
  it("allows explicitly zero bond but rejects zero payment", () => {
    expect(amount("0")).toBe(0n);
    expect(() => amount("0", true)).toThrow();
  });
  it("converts precise percent and rejects excess precision", () => {
    expect(basisPoints("33.33")).toBe(3333);
    expect(() => basisPoints("33.333")).toThrow();
    expect(() => basisPoints("100.01")).toThrow();
  });
  it("conserves odd wei with independent bond forfeiture", () =>
    expect(settlement(101n, 5000, 7n)).toEqual({
      provider: 50n,
      client: 51n,
      forfeiture: 7n,
    }));
  it("matches the Ethereum empty UTF-8 keccak vector", () =>
    expect(hashText("")).toBe(
      "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470",
    ));
  it("preserves exact compact document bytes", () =>
    expect(serializeDocument({ version: 1, title: "A" })).toBe(
      '{"version":1,"title":"A"}',
    ));
  it("detects changed bytes before parsing metadata", () => {
    expect(verifyDocument('{"a":1}', hashText('{"a":1}'))).toBe(true);
    expect(verifyDocument('{"a":1}\n', hashText('{"a":1}'))).toBe(false);
  });
  it("rejects executable schemes and accepts HTTPS references", () => {
    expect(safeURL("javascript:alert(1)")).toBeUndefined();
    expect(safeURL("https://example.com")).toBe("https://example.com/");
  });
});
describe("wallet and chain-time lifecycle actions", () => {
  const actions = (
    state: number,
    wallet: string | undefined,
    now: bigint,
    registered = true,
    available = 5n,
  ) => actionsFor({ ...task, state }, wallet, now, registered, available);
  it("hides all mutations from visitors", () =>
    expect(actions(0, undefined, 50n)).toEqual([]));
  it("allows eligible provider at exact acceptance deadline", () =>
    expect(actions(0, provider, 100n)).toEqual(["acceptTask"]));
  it("blocks reviewer, client, unregistered and underbonded acceptance", () => {
    expect(actions(0, reviewer, 100n)).toEqual([]);
    expect(actions(0, client, 100n)).toEqual(["cancelTask"]);
    expect(actions(0, provider, 100n, false)).toEqual([]);
    expect(actions(0, provider, 100n, true, 4n)).toEqual([]);
  });
  it("allows expiry only strictly after deadline", () =>
    expect(actions(0, provider, 101n)).toEqual(["expireTask"]));
  it("only permits assigned provider submission through work deadline", () => {
    expect(actions(1, provider, 200n)).toEqual(["submitResult"]);
    expect(actions(1, client, 200n)).toEqual([]);
    expect(actions(1, client, 201n)).toEqual(["claimWorkTimeout"]);
  });
  it("only client reviews and timeout starts strictly afterward", () => {
    expect(actions(2, client, 300n)).toEqual(["approveResult", "openDispute"]);
    expect(actions(2, provider, 300n)).toEqual([]);
    expect(actions(2, provider, 301n)).toEqual(["claimReviewTimeout"]);
  });
  it("only reviewer decides through seven-day boundary", () => {
    expect(actions(3, reviewer, 605200n)).toEqual(["resolveDispute"]);
    expect(actions(3, client, 605200n)).toEqual([]);
    expect(actions(3, client, 605201n)).toEqual(["claimDisputeTimeout"]);
  });
  it("permits a single client rating only after settlement", () => {
    expect(actions(4, client, 900n)).toEqual(["rateTask"]);
    expect(
      actionsFor({ ...task, state: 4, rating: 5 }, client, 900n, true, 5n),
    ).toEqual([]);
    expect(actions(5, client, 900n)).toEqual([]);
    expect(actions(6, client, 900n)).toEqual([]);
  });
});
