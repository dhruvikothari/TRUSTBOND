"use client";
import React, { useState } from "react";
import Link from "next/link";
import { date, eth, short, states } from "../lib/format";
import type { Metadata } from "../lib/documents";
export function PageHeading({ title, text }: { title: string; text: string }) {
  return (
    <div className="page-heading">
      <p className="eyebrow">TrustBond / Testnet workspace</p>
      <h1>{title}</h1>
      <p>{text}</p>
    </div>
  );
}
export function Status({ state }: { state: number }) {
  return (
    <span className={`badge s${state}`}>{states[state] ?? "Unknown"}</span>
  );
}
export function Address({ value }: { value: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <span className="row">
      <span className="address" title={value}>
        {short(value)}
      </span>
      <button
        className="copy"
        aria-label={`Copy address ${value}`}
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
          } catch {
            setCopied(false);
          }
        }}
      >
        {copied ? "Copied" : "Copy"}
      </button>
    </span>
  );
}
export function Empty({
  title,
  text,
  href,
  label,
}: {
  title: string;
  text: string;
  href?: string;
  label?: string;
}) {
  return (
    <div className="empty">
      <h2>{title}</h2>
      <p className="muted">{text}</p>
      {href && (
        <Link className="button primary" href={href}>
          {label}
        </Link>
      )}
    </div>
  );
}
export function Loading() {
  return (
    <div aria-busy="true" aria-label="Loading on-chain data" className="grid">
      {[0, 1, 2].map((i) => (
        <div key={i} className="skeleton" />
      ))}
    </div>
  );
}
export function LocalNotice() {
  return (
    <div className="local-banner">
      Local documents are stored in this browser only. They are not permanently
      hosted. Export exact bytes to share them with another browser.
    </div>
  );
}
export function TaskCard({
  task,
}: {
  task: {
    id: bigint;
    state: number;
    payment: bigint;
    workDeadline: bigint;
    bondRequirement: bigint;
    reviewer: string;
    metadata?: Metadata;
  };
}) {
  return (
    <article className="card">
      <div className="card-top">
        <span className="muted">Task #{task.id.toString()}</span>
        <Status state={task.state} />
      </div>
      <h3>
        <Link href={`/tasks/${task.id}`}>
          {task.metadata?.title ?? "Metadata unavailable"}
        </Link>
      </h3>
      <p className="muted">
        {task.metadata?.category ?? "Category unavailable"}
      </p>
      <div className="money">{eth(task.payment)}</div>
      <dl className="facts">
        <div>
          <dt>Work deadline</dt>
          <dd>{date(task.workDeadline)}</dd>
        </div>
        <div>
          <dt>Required bond</dt>
          <dd>{eth(task.bondRequirement)}</dd>
        </div>
        <div>
          <dt>Reviewer</dt>
          <dd title={task.reviewer}>{short(task.reviewer)}</dd>
        </div>
      </dl>
    </article>
  );
}
export function AboutContent() {
  return (
    <div className="about-content">
      <PageHeading
        title="Clear agreements, accountable work."
        text="A small testnet experiment in escrow, provider bonds, and transparent review."
      />
      <div className="two about-intro">
        <section className="card">
          <h2>What the chain records</h2>
          <p>
            TrustBond records task terms, payment escrow, bond reservations,
            commitments, state changes, and settlement. Ethereum does not judge
            whether an AI answer is correct, truthful, or safe.
          </p>
          <p>
            A client chooses the reviewer before work begins. That reviewer is
            trusted to compare the agreed criteria with the evidence. A
            blockchain record does not make this decision decentralized.
          </p>
        </section>
        <section className="card">
          <h2>What a hash proves</h2>
          <p>
            A keccak256 commitment proves that exact bytes match an agreed
            record. It does not prove quality. Text uses exact UTF-8 bytes
            without normalization; files use their raw bytes. Application JSON
            uses compact JSON.stringify bytes in a fixed key order.
          </p>
          <p>
            Descriptions, criteria, evidence, and files remain off-chain. Local
            demo documents live in this browser and can disappear when storage
            is cleared. Import and export exact document bytes to share them.
          </p>
        </section>
      </div>
      <section className="section about-lifecycle">
        <h2>A lifecycle with explicit exits</h2>
        <div className="flow">
          <span>Open → Accepted → Submitted → Settled</span>
          <br />
          <span>Submitted → Disputed → Settled</span>
          <br />
          <span>Open → Cancelled / Expired</span>
        </div>
        <ul className="info-list">
          <li>
            <strong>Escrow:</strong> the client deposits native test ETH when
            creating a task. Settlement credits recipients; each withdraws their
            own balance.
          </li>
          <li>
            <strong>Bond:</strong> acceptance reserves the agreed provider bond.
            Reserved bond cannot be withdrawn. A missed work deadline forfeits
            exactly the agreed cap to the client. A reviewer may choose
            forfeiture up to that cap.
          </li>
          <li>
            <strong>Timeouts:</strong> unaccepted work expires; late work
            refunds the client; an unanswered submission pays the provider. If
            the assigned reviewer does not decide within seven days, anyone can
            refund the client and release the bond. This fallback can deny
            payment for completed work.
          </li>
          <li>
            <strong>Reputation:</strong> settled tasks include all settlement
            outcomes. On-time submissions, explicit approvals, reviewer
            outcomes, and one client rating per settled task remain separate
            counters. Ratings are neither identity verification nor a guarantee
            of future quality.
          </li>
        </ul>
      </section>
      <section className="card section">
        <h2>Presentation architecture</h2>
        <pre>
          {
            "Browser / Next.js + wagmi + viem\n    ↓ public RPC reads / wallet-signed writes\nTrustBond contract\n    ├─ Provider registry + refundable bond\n    ├─ Task lifecycle + escrow\n    └─ Review decisions + pull withdrawals\n\nOff-chain: browser-local JSON / external references\nOn-chain: URI + keccak256 commitment"
          }
        </pre>
        <p>
          This semester MVP uses Anvil or Sepolia test ETH only. It does not
          implement ERC-8004 and is not production-ready. It provides no
          identity verification, permanent document hosting, or automated
          correctness oracle.
        </p>
      </section>
    </div>
  );
}
