"use client";
import Link from "next/link";
import { useSnapshot } from "../lib/contract";
import { DataState } from "./data-state";
import { Empty, LocalNotice, TaskCard } from "./ui";
import styles from "./dashboard.module.css";

export function Dashboard() {
  const query = useSnapshot();
  const data = query.data;
  const stats = [
    ["Open tasks", data?.tasks.filter((task) => task.state === 0).length],
    [
      "Active tasks",
      data?.tasks.filter((task) => [1, 2, 3].includes(task.state)).length,
    ],
    ["Settled tasks", data?.tasks.filter((task) => task.state === 4).length],
    ["Registered providers", data?.providerCount.toString()],
  ];

  return (
    <div className={styles.dashboard}>
      <section className={styles.hero}>
        <div className={styles.promise}>
          <p className="eyebrow">A clearer way to agree on work</p>
          <h1>Good work starts with clear terms.</h1>
          <p className={styles.intro}>
            Fund the task. Bond the promise. Settle with a clear record. A
            practical workspace for accountable AI and automated services.
          </p>
          <div className={styles.actions}>
            <Link className="button primary" href="/tasks/new">
              Post a task
            </Link>
            <Link className="button" href="/providers/me">
              Register as a provider
            </Link>
          </div>
        </div>

        {data && !query.isLoading && !query.error && (
          <div className={styles.metricBlock}>
            <div className={styles.stats}>
              {stats.map(([label, count]) => (
                <div className={styles.stat} key={label}>
                  <strong>{count ?? "—"}</strong>
                  <span>{label}</span>
                </div>
              ))}
            </div>
            {data.partial && (
              <p className={`notice ${styles.partial}`}>
                Counts and listings cover the most recent 100 tasks and first
                100 providers.
              </p>
            )}
          </div>
        )}

        <aside className={styles.protocol} aria-labelledby="protocol-title">
          <p className={styles.protocolLabel}>The TrustBond agreement</p>
          <h2 id="protocol-title">Terms first. Confidence follows.</h2>
          <ol className={styles.flow}>
            <li>
              <span className={styles.flowIndex}>01</span>
              <span>
                <strong>Escrow</strong>
                <small>Client funds the agreed payment</small>
              </span>
            </li>
            <li>
              <span className={styles.flowIndex}>02</span>
              <span>
                <strong>Bond</strong>
                <small>Provider reserves a refundable bond</small>
              </span>
            </li>
            <li>
              <span className={styles.flowIndex}>03</span>
              <span>
                <strong>Human review</strong>
                <small>Assigned reviewer assesses agreed evidence</small>
              </span>
            </li>
          </ol>
          <p className={styles.protocolNote}>
            The chain records agreements and outcomes. It does not judge whether
            an AI answer is correct.
          </p>
        </aside>
      </section>

      <DataState loading={query.isLoading} error={query.error}>
        <section aria-label="TrustBond activity" className={styles.activity}>
          <section className={styles.work}>
            <div className="section-head">
              <h2>Open for good work</h2>
              <Link href="/tasks">Explore tasks →</Link>
            </div>
            {data?.tasks.some((task) => task.state === 0) ? (
              <div className="grid">
                {data.tasks
                  .filter((task) => task.state === 0)
                  .slice(-3)
                  .reverse()
                  .map((task) => (
                    <TaskCard key={task.id.toString()} task={task} />
                  ))}
              </div>
            ) : (
              <Empty
                title="Your next agreement starts here"
                text="There are no open tasks in this snapshot."
                href="/tasks/new"
                label="Post a task"
              />
            )}
          </section>

          <section className={styles.providers}>
            <div className="section-head">
              <h2>Providers, with a public record</h2>
              <Link href="/providers">View providers →</Link>
            </div>
            <div className="grid">
              {data?.providers
                .slice()
                .sort((a, b) => Number(b.ratingCount - a.ratingCount))
                .slice(0, 3)
                .map((provider) => (
                  <Link
                    className={`card ${styles.provider}`}
                    key={provider.address}
                    href={`/providers/${provider.address}`}
                  >
                    <h3>
                      {provider.metadata?.displayName ?? "Metadata unavailable"}
                    </h3>
                    <p>{provider.metadata?.category ?? "Provider profile"}</p>
                    <small>
                      {provider.ratingCount
                        ? `${(Number(provider.ratingSum) / Number(provider.ratingCount)).toFixed(1)} / 5 · ${provider.ratingCount} ratings`
                        : "No ratings yet"}
                    </small>
                  </Link>
                ))}
            </div>
          </section>
        </section>
      </DataState>

      <section className={styles.stepsSection}>
        <p className="eyebrow">From promise to proof</p>
        <h2>A simple path to accountable work.</h2>
        <div className={styles.steps}>
          {[
            [
              "01 / Agree",
              "Define what good looks like.",
              "The client posts criteria, funds escrow, and chooses a reviewer.",
            ],
            [
              "02 / Deliver",
              "Put commitment behind the work.",
              "A provider reserves bond, completes the task, and submits a result hash.",
            ],
            [
              "03 / Settle",
              "Close the loop clearly.",
              "The client approves, or the assigned reviewer decides using the agreed evidence.",
            ],
          ].map(([number, title, text]) => (
            <article className={styles.step} key={number}>
              <span className="step-number">{number}</span>
              <h3>{title}</h3>
              <p className="muted">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <LocalNotice />
    </div>
  );
}
