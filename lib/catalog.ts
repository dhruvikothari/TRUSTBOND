export type CatalogTask = {
  id: bigint;
  state: number;
  payment: bigint;
  bondRequirement: bigint;
  workDeadline: bigint;
  metadata?: { title?: string; description?: string; category?: string };
};
export type TaskFilters = {
  search: string;
  category: string;
  state: string;
  min: bigint;
  max: bigint | undefined;
  bond: bigint | undefined;
  deadline: bigint;
  sort: string;
};
export function filterTasks<T extends CatalogTask>(
  tasks: T[],
  filters: TaskFilters,
): T[] {
  const search = filters.search.toLowerCase();
  return tasks
    .filter(
      (task) =>
        (!search ||
          `${task.metadata?.title ?? ""} ${task.metadata?.description ?? ""}`
            .toLowerCase()
            .includes(search)) &&
        (!filters.category || task.metadata?.category === filters.category) &&
        (!filters.state || String(task.state) === filters.state) &&
        task.payment >= filters.min &&
        (filters.max === undefined || task.payment <= filters.max) &&
        (filters.bond === undefined || task.bondRequirement <= filters.bond) &&
        (!filters.deadline || task.workDeadline <= filters.deadline),
    )
    .sort((a, b) => {
      const first =
        filters.sort === "payment"
          ? b.payment
          : filters.sort === "deadline"
            ? a.workDeadline
            : b.id;
      const second =
        filters.sort === "payment"
          ? a.payment
          : filters.sort === "deadline"
            ? b.workDeadline
            : a.id;
      return first < second ? -1 : first > second ? 1 : 0;
    });
}
