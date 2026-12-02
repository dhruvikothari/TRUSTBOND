"use client";
import { useState } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import { useEvents, useSnapshot } from "../lib/contract";
import { date, eth, short, states } from "../lib/format";
import { PageHeading, Empty } from "./ui";
import { DataState, WriteGuard } from "./data-state";
import { TxLink } from "./transactions";
import styles from "./history.module.css";
export function Disputes() {
  const query = useSnapshot();
  const { address } = useAccount();
  const [role, setRole] = useState("all");
  const [state, setState] = useState("3");
  const tasks =
    query.data?.tasks.filter(
      (task) =>
        task.evidenceURI &&
        String(task.state) === state &&
        ["client", "provider", "reviewer"].some(
          (key) =>
            (role === "all" || role === key) &&
            task[key as "client" | "provider" | "reviewer"].toLowerCase() ===
              address?.toLowerCase(),
        ),
    ) ?? [];
  const myRoles = (task: (typeof tasks)[number]) =>
    (["client", "provider", "reviewer"] as const).filter(
      (key) =>
        task[key].toLowerCase() === address?.toLowerCase() &&
        (role === "all" || role === key),
    );
  return (
    <>
      <PageHeading
        title="Dispute center"
        text="Review the agreed criteria, evidence commitments, and assigned roles. Only the designated reviewer can decide a live dispute."
      />
      <WriteGuard>
        <DataState loading={query.isLoading} error={query.error}>
          <div className={`card filters ${styles.disputeFilters}`}>
            <label>
              Your role
              <select
                value={role}
                onChange={(event) => setRole(event.target.value)}
              >
                <option value="all">All my roles</option>
                <option value="client">Client</option>
                <option value="provider">Provider</option>
                <option value="reviewer">Assigned reviewer</option>
              </select>
            </label>
            <label>
              Decision state
              <select
                value={state}
                onChange={(event) => setState(event.target.value)}
              >
                <option value="3">Awaiting decision</option>
                <option value="4">Settled disputes</option>
              </select>
            </label>
          </div>
          <p className="notice">
            A reviewer evaluates the agreed acceptance criteria and evidence.
            The reviewer cannot change the escrow payment and can forfeit bond
            only up to the client&apos;s original cap. Open a task to inspect
            the record and submit an eligible decision.
          </p>
          {query.data?.partial && (
            <p className="muted">
              Showing relevant disputes within the most recent 100 tasks.
            </p>
          )}
          {tasks.length ? (
            <div className={styles.disputeList}>
              {tasks.map((task) => {
                const taskRoles = myRoles(task);
                const decision = String(task.state) === "3";
                return (
                  <article className={`card ${styles.disputeRecord}`} key={task.id.toString()}>
                    <div className={styles.recordTop}>
                      <span className="muted">Dispute record · Task #{task.id.toString()}</span>
                      <span className={`badge s${task.state}`}>
                        {decision ? "Awaiting decision" : "Dispute settled"}
                      </span>
                    </div>
                    <h2 className={styles.recordTitle}>
                      <Link href={`/tasks/${task.id}`}>
                        {task.metadata?.title ?? `Task #${task.id.toString()}`}
                      </Link>
                    </h2>
                    <div className={styles.disputeFacts}>
                      <div>
                        <span>Task state</span>
                        <strong>{states[task.state] ?? "Unknown"}</strong>
                      </div>
                      <div>
                        <span>Your role</span>
                        <strong>{taskRoles.map((item) => item === "reviewer" ? "Assigned reviewer" : item === "client" ? "Client" : "Provider").join(", ")}</strong>
                      </div>
                      <div>
                        <span>Assigned reviewer</span>
                        <strong>{task.reviewer}</strong>
                      </div>
                      <div>
                        <span>Escrow amount</span>
                        <strong>{eth(task.payment)}</strong>
                      </div>
                    </div>
                    <Link className={`button primary ${styles.taskLink}`} href={`/tasks/${task.id}`}>
                      Review task record <span aria-hidden="true">→</span>
                    </Link>
                  </article>
                );
              })}
            </div>
          ) : (
            <Empty
              title="No disputes in this view"
              text="Only disputes involving the connected wallet appear here. Change role or state to inspect a different view."
              href="/tasks"
              label="Browse task agreements"
            />
          )}
        </DataState>
      </WriteGuard>
    </>
  );
}
export function Activity() {
  const events = useEvents();
  const snapshot = useSnapshot();
  const [filters, setFilters] = useState({
    search: "",
    address: "",
    state: "",
    category: "",
    from: "",
    to: "",
  });
  const change = (key: keyof typeof filters, value: string) =>
    setFilters({ ...filters, [key]: value });
  const listed =
    events.data?.events.filter((event) => {
      const task = snapshot.data?.tasks.find(
        (task) => task.id === event.args.taskId,
      );
      const text =
        `${event.name} ${Object.values(event.args).map(String).join(" ")} ${task?.metadata?.title ?? ""}`.toLowerCase();
      const day = new Date(Number(event.timestamp) * 1000)
        .toISOString()
        .slice(0, 10);
      return (
        (!filters.search || text.includes(filters.search.toLowerCase())) &&
        (!filters.address ||
          event.actor.toLowerCase().includes(filters.address.toLowerCase())) &&
        (!filters.state || String(task?.state) === filters.state) &&
        (!filters.category || task?.metadata?.category === filters.category) &&
        (!filters.from || day >= filters.from) &&
        (!filters.to || day <= filters.to)
      );
    }) ?? [];
  return (
    <>
      <PageHeading
        title="Activity & history"
        text="An inspectable record of contract events, real block times, and transaction receipts."
      />
      <div className={`card filters ${styles.activityFilters}`}>
        <label>
          Search events or tasks
          <input
            value={filters.search}
            onChange={(event) => change("search", event.target.value)}
          />
        </label>
        <label>
          Actor address
          <input
            value={filters.address}
            onChange={(event) => change("address", event.target.value)}
          />
        </label>
        <label>
          Task status
          <select
            value={filters.state}
            onChange={(event) => change("state", event.target.value)}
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
          Category
          <select
            value={filters.category}
            onChange={(event) => change("category", event.target.value)}
          >
            <option value="">All categories</option>
            {[
              ...new Set(
                snapshot.data?.tasks
                  .map((task) => task.metadata?.category)
                  .filter(Boolean),
              ),
            ].map((category) => (
              <option key={category}>{category}</option>
            ))}
          </select>
        </label>
        <label>
          From date (UTC)
          <input
            type="date"
            value={filters.from}
            onChange={(event) => change("from", event.target.value)}
          />
        </label>
        <label>
          Through date (UTC)
          <input
            type="date"
            value={filters.to}
            onChange={(event) => change("to", event.target.value)}
          />
        </label>
        <button
          onClick={() =>
            setFilters({
              search: "",
              address: "",
              state: "",
              category: "",
              from: "",
              to: "",
            })
          }
        >
          Clear filters
        </button>
      </div>
      <DataState loading={events.isLoading} error={events.error}>
        <p className="notice">
          {events.data?.partial
            ? "Partial event history: the most recent 30,000 blocks."
            : "History begins at the configured deployment block."}{" "}
          Reads use 1,000-block chunks. Task metadata/status filters cover only
          the most recent 100 tasks; missing documents are never invented.
        </p>
        {listed.length ? (
          <>
          <p className={styles.resultCount}>
            {listed.length} {listed.length === 1 ? "event" : "events"} in this view
          </p>
          <div className={styles.activityList}>
            {listed.map((event) => (
              <article className={`card ${styles.activityRecord}`} key={`${event.hash}-${event.index}`}>
                <div className={styles.activityHeading}>
                  <div>
                    <p className={styles.eventLabel}>Contract event</p>
                    <h2>{event.name.replace(/([a-z])([A-Z])/g, "$1 $2")}</h2>
                  </div>
                  <p className={styles.eventTime}>
                    {date(event.timestamp)}<span>Block {event.block.toString()}</span>
                  </p>
                </div>
                <div className={styles.eventDetails}>
                <div className={styles.eventTarget}>
                {typeof event.args.taskId === "bigint" && (
                  <p className={styles.eventFact}>
                    <span>Task</span>
                    <Link href={`/tasks/${event.args.taskId}`}>
                      {snapshot.data?.tasks.find((task) => task.id === event.args.taskId)?.metadata?.title ?? `Task #${event.args.taskId.toString()}`}
                    </Link>
                  </p>
                )}
                {typeof event.args.provider === "string" && (
                  <p className={styles.eventFact}>
                    <span>Provider</span>
                    <Link href={`/providers/${event.args.provider}`}>
                      {short(event.args.provider)} profile →
                    </Link>
                  </p>
                )}
                </div>
                <div className={styles.actor}>
                  <span>Transaction sender</span>
                  <code title={event.actor}>{event.actor}</code>
                </div>
                </div>
                <details>
                  <summary>Contract event values</summary>
                  <pre>
                    {JSON.stringify(
                      event.args,
                      (_, value) =>
                        typeof value === "bigint" ? value.toString() : value,
                      2,
                    )}
                  </pre>
                </details>
                <div className={styles.transaction}>
                  <span>Transaction</span>
                  <TxLink hash={event.hash} />
                </div>
              </article>
            ))}
          </div>
          </>
        ) : (
          <Empty
            title="No matching events"
            text="Change your filters, or complete the first agreement on this deployment."
            href="/tasks"
            label="Browse tasks"
          />
        )}
      </DataState>
    </>
  );
}
