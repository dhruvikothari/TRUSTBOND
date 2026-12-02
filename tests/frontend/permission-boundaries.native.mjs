import { test } from "node:test";
import assert from "node:assert/strict";
import { actionsFor } from "../../lib/permissions.ts";
const task = {
  client: "0x1",
  provider: "0x2",
  reviewer: "0x3",
  state: 0,
  acceptanceDeadline: 100n,
  workDeadline: 200n,
  reviewDeadline: 300n,
  disputeOpenedAt: 400n,
  bondRequirement: 5n,
  rating: 0,
};
test("provider acceptance and permissionless expiry have disjoint exact boundaries", () => {
  assert.deepEqual(actionsFor(task, "0x2", 100n, true, 5n), ["acceptTask"]);
  assert.deepEqual(actionsFor(task, "0x2", 101n, true, 5n), ["expireTask"]);
  assert.deepEqual(actionsFor(task, undefined, 101n, true, 5n), []);
});
