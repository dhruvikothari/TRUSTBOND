"use client";
import { useEffect, useState } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import { isHex, zeroHash } from "viem";
import { useEvents, useSnapshot, useTask, type Task } from "../lib/contract";
import { boundaryPending } from "../lib/clock";
import { useEstimatedChainTime } from "./chain-clock";
import { actionsFor, type Action } from "../lib/permissions";
import {
  amount,
  basisPoints,
  downloadDocument,
  hashText,
  saveDocument,
  serializeDocument,
  settlement,
} from "../lib/documents";
import { date, eth, reasons } from "../lib/format";
import { Address, Empty, LocalNotice, PageHeading, Status } from "./ui";
import { DataState, WriteGuard } from "./data-state";
import { DocumentPanel, VerifyResult } from "./documents";
import { Credits } from "./provider-profile";
import { TxLink, useTransaction } from "./transactions";
import styles from "./task-detail.module.css";
const labels: Record<Action, string> = {
  acceptTask: "Accept task",
  cancelTask: "Cancel task",
  expireTask: "Expire task & refund",
  submitResult: "Submit result",
  approveResult: "Approve result",
  openDispute: "Open dispute",
  claimWorkTimeout: "Claim work timeout",
  claimReviewTimeout: "Claim review timeout",
  resolveDispute: "Resolve dispute",
  claimDisputeTimeout: "Claim dispute timeout",
  rateTask: "Save rating",
};
function TaskActions({ task }: { task: Task }) {
  const { address } = useAccount();
  const snapshot = useSnapshot();
  const { request, busy } = useTransaction();
  const [error, setError] = useState("");
  const [form, setForm] = useState({
    resultURI: "",
    resultText: "",
    resultHash: "",
    reason: "",
    references: "",
    percent: "50",
    forfeiture: "0",
    rationale: "",
    rating: "5",
  });
  const [document, setDocument] = useState("");
  const own = snapshot.data?.ownProvider;
  const actions = actionsFor(
    task,
    address,
    snapshot.data?.now ?? 0n,
    own?.registered ?? false,
    own ? own.totalBond - own.reservedBond : 0n,
  );
  const field = (key: keyof typeof form, value: string) =>
    setForm({ ...form, [key]: value });
  let preview: ReturnType<typeof settlement> | undefined;
  try {
    preview = settlement(
      task.payment,
      basisPoints(form.percent),
      amount(form.forfeiture),
    );
  } catch {}
  function act(action: Action) {
    setError("");
    try {
      let args: readonly unknown[] = [task.id],
        details = "";
      switch (action) {
        case "acceptTask":
          details = `Accept the published criteria, reviewer ${task.reviewer}, payment ${eth(task.payment)}, and work deadline ${date(task.workDeadline)}. Reserve ${eth(task.bondRequirement)} of your bond. Up to ${eth(task.maxBondForfeiture)} may be forfeited to the client. Your reserved bond cannot be withdrawn until settlement. The named reviewer may be absent: after seven days without a dispute decision, payment refunds the client and your bond releases even if you submitted work.`;
          break;
        case "cancelTask":
          details = `Cancel this unaccepted task. Credit its full ${eth(task.payment)} escrow payment back to client ${task.client}. This cannot be reversed.`;
          break;
        case "expireTask":
          details = `The acceptance deadline passed. Finalize Expired and credit ${eth(task.payment)} to client ${task.client}. The caller earns nothing.`;
          break;
        case "claimWorkTimeout":
          details = `The work deadline passed without a submission. Refund ${eth(task.payment)} and forfeit the agreed ${eth(task.maxBondForfeiture)} bond cap to client ${task.client}. Release the remaining reserved bond. This settlement is final.`;
          break;
        case "claimReviewTimeout":
          details = `The review window passed without a dispute. Credit ${eth(task.payment)} to provider ${task.provider} and release their reserved bond. This settlement is final.`;
          break;
        case "claimDisputeTimeout":
          details = `The reviewer did not decide within seven days. Refund ${eth(task.payment)} to client ${task.client} and release the provider bond without forfeiture. This final fallback may deny payment for completed work.`;
          break;
        case "approveResult":
          details = `Accept the result as meeting the agreed criteria. Credit ${eth(task.payment)} to provider ${task.provider} and release ${eth(task.bondRequirement)} of reserved bond with no forfeiture. This settlement is final.`;
          break;
        case "submitResult": {
          if (!form.resultURI.trim())
            throw new Error(
              "Enter a result reference. It must identify the public result or evidence.",
            );
          const hash = form.resultHash.trim() || hashText(form.resultText);
          if (!form.resultHash && !form.resultText)
            throw new Error(
              "Enter exact result text to hash, or its bytes32 hash.",
            );
          if (!isHex(hash) || hash.length !== 66 || hash === zeroHash)
            throw new Error("Result hash must be a nonzero bytes32 value.");
          args = [task.id, form.resultURI.trim(), hash];
          details = `Commit this result reference and hash: ${form.resultURI}\n${hash}\nThe review period starts when this transaction is mined. The app does not upload the reference.`;
          break;
        }
        case "openDispute": {
          if (!form.reason.trim())
            throw new Error(
              "Explain why the result does not meet the agreed criteria.",
            );
          const saved = saveDocument({
            version: 1,
            reason: form.reason.trim(),
            references: form.references.trim(),
          });
          setDocument(saved.text);
          args = [task.id, saved.uri, saved.hash];
          details = `Open one dispute for assigned reviewer ${task.reviewer}. Payment and reserved bond remain locked until a reviewer decision or the seven-day fallback. Your reason and evidence reference are committed; the browser-local document must be exported to share.`;
          break;
        }
        case "resolveDispute": {
          if (!form.rationale.trim())
            throw new Error(
              "Provide a written rationale against the agreed criteria.",
            );
          const bps = basisPoints(form.percent),
            forfeiture = amount(form.forfeiture);
          if (forfeiture > task.maxBondForfeiture)
            throw new Error(
              "Bond forfeiture exceeds the cap agreed when this task was funded.",
            );
          const split = settlement(task.payment, bps, forfeiture);
          const saved = saveDocument({
            version: 1,
            explanation: form.rationale.trim(),
          });
          setDocument(saved.text);
          args = [task.id, bps, forfeiture, saved.uri, saved.hash];
          details = `Final decision: provider ${task.provider} receives ${eth(split.provider)}. Client ${task.client} receives ${eth(split.client)} payment refund plus ${eth(split.forfeiture)} forfeited bond. Total escrow remains ${eth(task.payment)}. All remaining reserved bond is released. This settlement is final; export your browser-local rationale to share it.`;
          break;
        }
        case "rateTask": {
          const rating = Number(form.rating);
          if (!Number.isInteger(rating) || rating < 1 || rating > 5)
            throw new Error("Rating must be an integer from one to five.");
          args = [task.id, rating];
          details = `Record one immutable ${rating}/5 client rating for this provider. It contributes to their rating count and sum; it cannot be edited.`;
          break;
        }
      }
      request({ title: labels[action], details, functionName: action, args });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Check the action inputs.",
      );
    }
  }
  return (
    <section className={styles.actions}>
      <p className="eyebrow">Your next action</p>
      <h2>
        {[4, 5, 6].includes(task.state)
          ? "Review this agreement"
          : "Move the agreement forward"}
      </h2>
      <WriteGuard>
        {!actions.length && (
          <p className="muted">
            No lifecycle action is available to your wallet in this state.{" "}
            {task.state === 0 && !own?.registered && (
              <Link href="/providers/me">
                Register a provider profile and fund a bond to accept eligible
                work.
              </Link>
            )}
          </p>
        )}
        {error && (
          <p className="notice error" role="alert">
            {error}
          </p>
        )}
        {actions.includes("submitResult") && (
          <>
            <label htmlFor="result-uri">Result reference</label>
            <input
              id="result-uri"
              value={form.resultURI}
              onChange={(event) => field("resultURI", event.target.value)}
            />
            <small>
              URI or content identifier. This app does not upload or permanently
              host the result.
            </small>
            <label htmlFor="result-text">Result text to hash</label>
            <textarea
              id="result-text"
              value={form.resultText}
              onChange={(event) => field("resultText", event.target.value)}
            />
            <label htmlFor="result-hash">
              Or an existing bytes32 result hash
            </label>
            <input
              id="result-hash"
              value={form.resultHash}
              onChange={(event) => field("resultHash", event.target.value)}
            />
            <small>
              An existing hash takes precedence over text. Use exact raw file
              bytes when hashing a file.
            </small>
          </>
        )}
        {actions.includes("openDispute") && (
          <>
            <label htmlFor="dispute-reason">Dispute reason</label>
            <textarea
              id="dispute-reason"
              value={form.reason}
              onChange={(event) => field("reason", event.target.value)}
            />
            <label htmlFor="evidence-references">Evidence references</label>
            <textarea
              id="evidence-references"
              value={form.references}
              onChange={(event) => field("references", event.target.value)}
            />
            <small>
              Use public evidence only. Export the committed document and share
              it with the reviewer.
            </small>
          </>
        )}
        {actions.includes("resolveDispute") && (
          <>
            <label htmlFor="provider-percent">Provider payment (%)</label>
            <input
              id="provider-percent"
              inputMode="decimal"
              value={form.percent}
              onChange={(event) => field("percent", event.target.value)}
            />
            <label htmlFor="forfeiture">Bond forfeiture (ETH)</label>
            <input
              id="forfeiture"
              inputMode="decimal"
              value={form.forfeiture}
              onChange={(event) => field("forfeiture", event.target.value)}
            />
            <small>
              Maximum: {eth(task.maxBondForfeiture)}. Forfeiture is credited to
              the client separately from escrow.
            </small>
            <label htmlFor="decision-rationale">Decision rationale</label>
            <textarea
              id="decision-rationale"
              value={form.rationale}
              onChange={(event) => field("rationale", event.target.value)}
            />
            {preview && (
              <div className="notice">
                <strong>Settlement preview</strong>
                <dl className="facts">
                  <div>
                    <dt>Provider payment</dt>
                    <dd>{eth(preview.provider)}</dd>
                  </div>
                  <div>
                    <dt>Client payment refund</dt>
                    <dd>{eth(preview.client)}</dd>
                  </div>
                  <div>
                    <dt>Bond credited to client</dt>
                    <dd>{eth(preview.forfeiture)}</dd>
                  </div>
                </dl>
              </div>
            )}
          </>
        )}
        {actions.includes("rateTask") && (
          <>
            <label htmlFor="rating">Rating (1–5)</label>
            <input
              id="rating"
              type="number"
              min="1"
              max="5"
              step="1"
              value={form.rating}
              onChange={(event) => field("rating", event.target.value)}
            />
            <small>
              One immutable rating updates the provider&apos;s on-chain rating
              count and average.
            </small>
          </>
        )}
        <div className="row section">
          {actions.map((action) => (
            <button
              className={
                ["openDispute", "cancelTask"].includes(action)
                  ? "danger"
                  : "primary"
              }
              disabled={busy}
              key={action}
              onClick={() => act(action)}
            >
              {labels[action]}
            </button>
          ))}
        </div>
        {document && (
          <button
            className="section"
            onClick={() => downloadDocument(document)}
          >
            Export exact evidence / rationale document
          </button>
        )}
      </WriteGuard>
    </section>
  );
}
export function TaskDetail({ id: raw }: { id: string }) {
  const { address } = useAccount();
  let id: bigint | undefined;
  try {
    if (/^\d+$/.test(raw) && BigInt(raw) > 0n) id = BigInt(raw);
  } catch {}
  const query = useTask(id);
  const snapshot = useSnapshot();
  const history = useEvents();
  const task = query.data;
  const chainTime = snapshot.data?.now ?? 0n;
  const estimatedTime = useEstimatedChainTime(
    chainTime,
    snapshot.data?.observedAt ?? 0,
  );
  const remaining = task ? task.reviewDeadline - estimatedTime : 0n;
  const deadline = task
    ? task.state === 0
      ? task.acceptanceDeadline
      : task.state === 1
        ? task.workDeadline
        : task.state === 2
          ? task.reviewDeadline
          : task.state === 3
            ? task.disputeOpenedAt + 604800n
            : 0n
    : 0n;
  const awaitingBlock = boundaryPending(chainTime, estimatedTime, deadline);
  const refresh = snapshot.refetch;
  useEffect(() => {
    if (awaitingBlock) void refresh();
  }, [awaitingBlock, refresh]);
  if (!id)
    return (
      <Empty
        title="Unknown task"
        text="Task IDs are positive whole numbers."
        href="/tasks"
        label="Browse tasks"
      />
    );

  const criteria = task?.metadata?.criteria;
  const criteriaMatch =
    criteria && hashText(serializeDocument(criteria)) === task?.criteriaHash;
  return (
    <div className={styles.workspace}>
      <PageHeading
        title={task?.metadata?.title ?? `Task #${id}`}
        text="An agreement with explicit roles, committed terms, and a traceable outcome."
      />
      <DataState loading={query.isLoading} error={query.error}>
        {task && (
          <>
            {awaitingBlock && (
              <div className="notice" role="status">
                The estimated deadline has passed. Waiting for the next chain
                block before enabling a timeout action.{" "}
                <button onClick={() => snapshot.refetch()}>
                  Refresh chain time
                </button>
              </div>
            )}
            <section className={styles.summary} aria-label="Agreement overview">
              <div className="row space">
                <p className="eyebrow">
                  Task #{task.id.toString()} · {task.metadata?.category ?? "Category unavailable"}
                </p>
                <Status state={task.state} />
              </div>
              <dl className={styles.highlights}>
                <div>
                  <dt>Escrow payment</dt>
                  <dd className={styles.amount}>{eth(task.payment)}</dd>
                </div>
                <div>
                  <dt>
                    {["Accept by", "Work due", "Review deadline", "Dispute fallback available after"][task.state] ?? "Settled at"}
                  </dt>
                  <dd>{date(deadline || task.settledAt)}</dd>
                </div>
                <div>
                  <dt>Your role</dt>
                  <dd>
                    {!address
                      ? "Wallet disconnected"
                      : address.toLowerCase() === task.client.toLowerCase()
                        ? "Client"
                        : address.toLowerCase() === task.provider.toLowerCase()
                          ? "Provider"
                          : address.toLowerCase() === task.reviewer.toLowerCase()
                            ? "Assigned reviewer"
                            : "Observer / prospective provider"}
                  </dd>
                </div>
              </dl>
              <dl className={styles.parties}>
                {[
                  ["Client", task.client],
                  ["Provider", task.provider],
                  ["Assigned reviewer", task.reviewer],
                ].map(([label, value]) => (
                  <div key={label}>
                    <dt>{label}</dt>
                    <dd><Address value={value} /></dd>
                  </div>
                ))}
              </dl>
            </section>
            <TaskActions
              key={`${task.id}-${task.state}-${task.rating}`}
              task={task}
            />
            <Credits />
            <div className={styles.recordHeading}>
              <p className="eyebrow">The agreement record</p>
              <h2>Terms, evidence &amp; outcome</h2>
              <p className="muted">
                The assigned reviewer assesses disputed work against the agreed
                criteria. A matching hash verifies committed bytes, not the quality
                or safety of the work.
              </p>
            </div>
            <LocalNotice />
            <div className={`${styles.records} section`}>
              <div className={styles.documents}>
                <section className="card">
                  <h2>The agreement</h2>
                  <p>
                    {task.metadata?.description ??
                      "Metadata unavailable in this browser. Import the task document below to inspect its description and checklist."}
                  </p>
                  <p className="muted">{task.metadataStatus}</p>
                  <h3>Acceptance checklist</h3>
                  {criteriaMatch ? (
                    <ul>
                      {criteria.map((criterion, i) => (
                        <li key={i}>{criterion}</li>
                      ))}
                    </ul>
                  ) : (
                    <p className={criteria ? "notice error" : "muted"}>
                      {criteria
                        ? "The checklist does not match the separately recorded criteria hash."
                        : "Acceptance checklist unavailable. Do not accept work without inspecting its terms."}
                    </p>
                  )}
                  <dl className="facts">
                    {[
                      ["Escrow payment", eth(task.payment)],
                      ["Required bond", eth(task.bondRequirement)],
                      ["Maximum forfeiture", eth(task.maxBondForfeiture)],
                      ["Created", date(task.createdAt)],
                      ["Accept by", date(task.acceptanceDeadline)],
                      ["Work due", date(task.workDeadline)],
                      [
                        "Review period",
                        `${task.reviewPeriod / 3600n} hours (${task.reviewPeriod} seconds)`,
                      ],
                      ["Review deadline", date(task.reviewDeadline)],
                    ].map(([label, value]) => (
                      <div key={label}>
                        <dt>{label}</dt>
                        <dd>{value}</dd>
                      </div>
                    ))}
                  </dl>
                  {task.state === 2 && (
                    <p className="notice">
                      Review time remaining:{" "}
                      {remaining > 0n
                        ? `${remaining / 3600n}h ${(remaining % 3600n) / 60n}m`
                        : "Window ended; review timeout is available after the deadline."}{" "}
                      · Estimated from the latest chain block plus elapsed
                      browser time. Contract checks remain authoritative.
                    </p>
                  )}
                </section>
                <DocumentPanel
                  title="Task terms document"
                  uri={task.metadataURI}
                  hash={task.metadataHash}
                />
                {task.resultURI && (
                  <>
                    <DocumentPanel
                      title="Submitted result"
                      uri={task.resultURI}
                      hash={task.resultHash}
                    />
                    <VerifyResult hash={task.resultHash} />
                  </>
                )}
                {task.evidenceURI && (
                  <DocumentPanel
                    title="Dispute evidence"
                    uri={task.evidenceURI}
                    hash={task.evidenceHash}
                  />
                )}
                <DocumentPanel
                  title="Reviewer rationale"
                  uri={task.rationaleURI}
                  hash={task.rationaleHash}
                />
                {[4, 5, 6].includes(task.state) && (
                  <section className="card">
                    <h2>Final settlement</h2>
                    <p>{reasons[task.settlementReason]}</p>
                    <dl className="facts">
                      {[
                        ["Provider payment", eth(task.providerPayout)],
                        ["Client payment refund", eth(task.clientRefund)],
                        ["Bond forfeited to client", eth(task.bondForfeited)],
                        ["Settled at", date(task.settledAt)],
                        [
                          "Client rating",
                          task.rating ? `${task.rating}/5` : "Not rated",
                        ],
                      ].map(([label, value]) => (
                        <div key={label}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="muted section">
                      Settlement credits can be withdrawn by each recipient
                      using their own connected wallet.
                    </p>
                  </section>
                )}
              </div>
              <aside className="stack">
                <section className="card">
                  <h2>On-chain timeline</h2>
                  {history.isLoading ? (
                    <p>Loading event history…</p>
                  ) : history.error ? (
                    <p role="alert">
                      Event history could not load:{" "}
                      {history.error.message.split("\n")[0]}
                    </p>
                  ) : (
                    <>
                      <small>
                        {history.data?.partial
                          ? "Partial history: most recent 30,000 blocks."
                          : "Events since the configured deployment block."}
                      </small>
                      <ul className="timeline section">
                        {history.data?.events
                          .filter(
                            (event) =>
                              event.args.taskId === task.id &&
                              event.name !== "TaskStateChanged",
                          )
                          .slice()
                          .reverse()
                          .map((event) => (
                            <li key={`${event.hash}-${event.index}`}>
                              <strong>
                                {event.name.replace(/([a-z])([A-Z])/g, "$1 $2")}
                              </strong>
                              <small>{date(event.timestamp)}</small>
                              <TxLink hash={event.hash} />
                            </li>
                          ))}
                      </ul>
                    </>
                  )}
                </section>
              </aside>
            </div>
          </>
        )}
      </DataState>
    </div>
  );
}
