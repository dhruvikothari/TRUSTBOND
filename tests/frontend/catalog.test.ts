import { describe, expect, it } from "vitest";
import { filterTasks } from "../../lib/catalog";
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
describe("task marketplace", () => {
  it("searches title and description case insensitively", () =>
    expect(
      filterTasks(tasks, { ...filters, search: "PAPERS" }).map((t) => t.id),
    ).toEqual([2n, 1n]));
  it("does not invent searchable text for unavailable metadata", () =>
    expect(filterTasks(tasks, { ...filters, search: "unavailable" })).toEqual(
      [],
    ));
  it("combines status, category, amount and bond limits", () =>
    expect(
      filterTasks(tasks, {
        ...filters,
        state: "0",
        category: "Research",
        min: 11n,
        max: 25n,
        bond: 3n,
        deadline: 95n,
      }).map((t) => t.id),
    ).toEqual([2n]));
  it("sorts exact wei and deadlines", () => {
    expect(
      filterTasks(tasks, { ...filters, sort: "payment" }).map((t) => t.id),
    ).toEqual([2n, 1n, 3n]);
    expect(
      filterTasks(tasks, { ...filters, sort: "deadline" }).map((t) => t.id),
    ).toEqual([2n, 1n, 3n]);
  });
});
it("distinguishes an absent maximum from an explicit zero payment or bond maximum", () => {
  const zeroBond = { ...base, id: 4n, bondRequirement: 0n };
  expect(
    filterTasks([...tasks, zeroBond], {
      ...filters,
      max: undefined,
      bond: 0n,
    }).map((task) => task.id),
  ).toEqual([4n]);
  expect(filterTasks(tasks, { ...filters, max: 0n, bond: undefined })).toEqual(
    [],
  );
  expect(
    filterTasks(tasks, { ...filters, max: undefined, bond: undefined }),
  ).toHaveLength(3);
});
