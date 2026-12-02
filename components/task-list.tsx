"use client";
import { useState } from "react";
import Link from "next/link";
import { useSnapshot } from "../lib/contract";
import { filterTasks } from "../lib/catalog";
import { amount } from "../lib/documents";
import { states } from "../lib/format";
import { DataState } from "./data-state";
import { Empty, PageHeading, TaskCard } from "./ui";
import styles from "./task-list.module.css";

const initial = {
  search: "",
  category: "",
  state: "",
  min: "",
  max: "",
  bond: "",
  deadline: "",
  sort: "newest",
};

export function TaskList() {
  const query = useSnapshot();
  const [filters, setFilters] = useState(initial);
  let error = "";
  let tasks = query.data?.tasks ?? [];
  try {
    tasks = filterTasks(tasks, {
      ...filters,
      min: filters.min ? amount(filters.min) : 0n,
      max: filters.max ? amount(filters.max) : undefined,
      bond: filters.bond ? amount(filters.bond) : undefined,
      deadline: filters.deadline
        ? BigInt(Math.floor(new Date(filters.deadline).getTime() / 1000))
        : 0n,
    });
  } catch (e) {
    error = e instanceof Error ? e.message : "Invalid filters.";
    tasks = [];
  }

  const change = (key: keyof typeof initial, value: string) =>
    setFilters({ ...filters, [key]: value });
  const sourceTasks = query.data?.tasks ?? [];
  const categories = [
    ...new Set(sourceTasks.map((task) => task.metadata?.category).filter(Boolean)),
  ];
  const hasFilters =
    filters.search !== "" ||
    filters.category !== "" ||
    filters.state !== "" ||
    filters.min !== "" ||
    filters.max !== "" ||
    filters.bond !== "" ||
    filters.deadline !== "" ||
    filters.sort !== initial.sort;

  return (
    <>
      <div className={styles.intro}>
        <PageHeading
          title="Task marketplace"
          text="Find clearly scoped work backed by test ETH escrow. Inspect the terms, bond, and reviewer before accepting."
        />
        <Link className={`button primary ${styles.postButton}`} href="/tasks/new">
          Post a task
        </Link>
      </div>

      <section className={styles.discovery} aria-labelledby="discovery-title">
        <div className={styles.discoveryHeading}>
          <div>
            <p className={styles.kicker}>Explore agreements</p>
            <h2 id="discovery-title">Find work with clear terms</h2>
          </div>
          <p className={styles.scanNote}>Filter by scope, state, and timing</p>
        </div>

        <div className={styles.filters}>
          <div className={styles.primaryFilters}>
            <label className={styles.searchField}>
              Search tasks
              <input
                value={filters.search}
                onChange={(e) => change("search", e.target.value)}
                placeholder="Title or description"
              />
            </label>
            <label>
              Category
              <select
                value={filters.category}
                onChange={(e) => change("category", e.target.value)}
              >
                <option value="">All categories</option>
                {categories.map((category) => (
                  <option key={category}>{category}</option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={filters.state}
                onChange={(e) => change("state", e.target.value)}
              >
                <option value="">All states</option>
                {states.map((state, i) => (
                  <option key={state} value={i}>
                    {state}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Sort by
              <select
                value={filters.sort}
                onChange={(e) => change("sort", e.target.value)}
              >
                <option value="newest">Newest</option>
                <option value="payment">Highest payment</option>
                <option value="deadline">Earliest deadline</option>
              </select>
            </label>
          </div>

          <details className={styles.advanced}>
            <summary>Payment, bond &amp; deadline</summary>
            <div className={styles.advancedFields}>
              <label>
                Minimum payment (ETH)
                <input
                  inputMode="decimal"
                  value={filters.min}
                  onChange={(e) => change("min", e.target.value)}
                />
              </label>
              <label>
                Maximum payment (ETH)
                <input
                  inputMode="decimal"
                  value={filters.max}
                  onChange={(e) => change("max", e.target.value)}
                />
              </label>
              <label>
                Maximum bond (ETH)
                <input
                  inputMode="decimal"
                  value={filters.bond}
                  onChange={(e) => change("bond", e.target.value)}
                />
              </label>
              <label>
                Deadline before
                <input
                  type="datetime-local"
                  value={filters.deadline}
                  onChange={(e) => change("deadline", e.target.value)}
                />
              </label>
            </div>
          </details>
        </div>
      </section>

      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}

      <DataState loading={query.isLoading} error={query.error}>
        <section className={styles.results} aria-labelledby="results-title">
          <div className={styles.resultsHeading}>
            <div>
              <p className={styles.kicker}>Marketplace results</p>
              <h2 id="results-title">Task agreements</h2>
              <p className={styles.resultCount} aria-live="polite">
                {tasks.length} {tasks.length === 1 ? "task" : "tasks"} found
              </p>
            </div>
            {hasFilters && (
              <button
                className={styles.clearButton}
                onClick={() => setFilters(initial)}
              >
                Clear filters
              </button>
            )}
          </div>

          {hasFilters && (
            <div className={styles.filterSummary} aria-label="Current filters">
              <span>Filtered by</span>
              {filters.search && <span className={styles.filterTag}>“{filters.search}”</span>}
              {filters.category && <span className={styles.filterTag}>{filters.category}</span>}
              {filters.state && (
                <span className={styles.filterTag}>{states[Number(filters.state)]}</span>
              )}
              {filters.sort !== initial.sort && (
                <span className={styles.filterTag}>
                  Sorted by {filters.sort === "payment" ? "highest payment" : "earliest deadline"}
                </span>
              )}
              {filters.min && <span className={styles.filterTag}>Min {filters.min} ETH</span>}
              {filters.max && <span className={styles.filterTag}>Max {filters.max} ETH</span>}
              {filters.bond && <span className={styles.filterTag}>Bond ≤ {filters.bond} ETH</span>}
              {filters.deadline && <span className={styles.filterTag}>Before {filters.deadline.replace("T", " ")}</span>}
            </div>
          )}

          {query.data?.partial && (
            <p className={`notice ${styles.coverageNotice}`}>
              Demo-scale listing: showing the most recent 100 tasks. Text filters
              search only browser-local metadata; filtered results describe this
              available set and may not include every task.
            </p>
          )}

          {tasks.length ? (
            <div className={`grid ${styles.taskGrid}`}>
              {tasks.map((task) => (
                <TaskCard key={task.id.toString()} task={task} />
              ))}
            </div>
          ) : (
            <Empty
              title="No matching tasks"
              text="Try clearing the filters, or create a new agreement."
              href="/tasks/new"
              label="Post a task"
            />
          )}
        </section>
      </DataState>
    </>
  );
}
