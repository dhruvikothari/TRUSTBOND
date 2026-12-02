import { test } from "node:test";
import assert from "node:assert/strict";
import {
  amount,
  basisPoints,
  settlement,
  hashText,
  serializeDocument,
  safeURL,
  verifyDocument,
} from "../../lib/documents.ts";
test("amount and percentage input remain exact and reject invalid numeric forms", () => {
  assert.equal(amount("0.000000000000000001"), 1n);
  assert.equal(basisPoints("33.33"), 3333);
  for (const input of ["-1", "1e3", "1.0000000000000000001", "abc", ""])
    assert.throws(() => amount(input));
  assert.throws(() => basisPoints("33.333"));
  assert.throws(() => basisPoints("100.01"));
});
test("byte commitments match known Ethereum keccak and detect changed bytes", () => {
  assert.equal(
    hashText(""),
    "0xc5d2460186f7233c927e7db2dcc703c0e500b653ca82273b7bfad8045d85a470",
  );
  assert.equal(
    serializeDocument({ version: 1, title: "A" }),
    '{"version":1,"title":"A"}',
  );
  assert.equal(verifyDocument("a\n", hashText("a")), false);
  assert.equal(safeURL("javascript:alert(1)"), undefined);
  assert.deepEqual(settlement(101n, 5000, 7n), {
    provider: 50n,
    client: 51n,
    forfeiture: 7n,
  });
});
