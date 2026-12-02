import { test } from "node:test";
import assert from "node:assert/strict";
import { filterTasks } from "../../lib/catalog.ts";
const base = {
  state: 0,
  payment: 10n,
  bondRequirement: 2n,
  workDeadline: 100n,
  metadata: {
    title: "Summarize research",
    description: "Scientific papers",
    category: "Research",
  },
};
const tasks = [
  { ...base, id: 1n },
  { ...base, id: 2n, payment: 20n, workDeadline: 90n },
  { ...base, id: 3n, state: 4, metadata: undefined },
];
const filters = {
  search: "",
  category: "",
  state: "",
  min: 0n,
  max: undefined,
  bond: undefined,
  deadline: 0n,
  sort: "newest",
};
test("task catalog searches committed text without inventing unavailable metadata", () => {
  assert.deepEqual(
    filterTasks(tasks, { ...filters, search: "PAPERS" }).map((t) => t.id),
    [2n, 1n],
  );
  assert.deepEqual(
    filterTasks(tasks, { ...filters, search: "unavailable" }),
    [],
  );
});
test("combined filters and exact wei sorting retain the right task", () => {
  assert.deepEqual(
    filterTasks(tasks, {
      ...filters,
      state: "0",
      category: "Research",
      min: 11n,
      max: 25n,
      bond: 3n,
      deadline: 95n,
    }).map((t) => t.id),
    [2n],
  );
});
