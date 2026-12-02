"use client";
import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import { decodeEventLog, isAddress, zeroAddress } from "viem";
import { trustBondABI } from "../lib/abi";
import {
  amount,
  downloadDocument,
  hashText,
  saveDocument,
  serializeDocument,
} from "../lib/documents";
import { useSnapshot } from "../lib/contract";
import { deployment } from "../lib/deployments";
import { eth, date } from "../lib/format";
import { DataState, WriteGuard } from "./data-state";
import { LocalNotice, PageHeading } from "./ui";
import { useTransaction } from "./transactions";
import styles from "./task-form.module.css";
const inputDate = (hours: number) => {
  const date = new Date(Date.now() + hours * 3600000);
  return new Date(date.getTime() - date.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
};
export function TaskForm() {
  const { address } = useAccount();
  const query = useSnapshot();
  const { request, busy } = useTransaction();
  const [step, setStep] = useState(0);
  const [error, setError] = useState("");
  const [created, setCreated] = useState<bigint>();
  const [document, setDocument] = useState("");
  const [form, setForm] = useState(() => ({
    title: "",
    category: "",
    description: "",
    criteria: "",
    payment: "",
    acceptance: inputDate(24),
    deadline: inputDate(72),
    reviewHours: "24",
    bond: "",
    cap: "",
    reviewer: "",
  }));
  const field = (key: keyof typeof form, value: string) =>
    setForm({ ...form, [key]: value });
  function values() {
    const payment = amount(form.payment, true),
      bond = amount(form.bond),
      cap = amount(form.cap);
    const acceptance = BigInt(
        Math.floor(new Date(form.acceptance).getTime() / 1000),
      ),
      deadline = BigInt(Math.floor(new Date(form.deadline).getTime() / 1000));
    if (acceptance <= (query.data?.now ?? 0n) || deadline <= acceptance)
      throw new Error(
        "Acceptance must be in the future and before the work deadline.",
      );
    if (!/^\d+$/.test(form.reviewHours) || BigInt(form.reviewHours) === 0n)
      throw new Error(
        "Review period must be a positive whole number of hours.",
      );
    if (cap > bond)
      throw new Error("Maximum forfeiture cannot exceed required bond.");
    if (
      !isAddress(form.reviewer) ||
      form.reviewer.toLowerCase() === zeroAddress ||
      form.reviewer.toLowerCase() === address?.toLowerCase()
    )
      throw new Error(
        "Use a nonzero reviewer address different from the client.",
      );
    return {
      payment,
      bond,
      cap,
      acceptance,
      deadline,
      review: BigInt(form.reviewHours) * 3600n,
    };
  }
  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      if (
        !form.title.trim() ||
        !form.category.trim() ||
        !form.description.trim() ||
        !form.criteria.trim()
      )
        throw new Error(
          "Complete the title, category, description, and acceptance checklist.",
        );
      if (step === 0) {
        setStep(1);
        return;
      }
      const terms = values();
      if (step === 1) {
        setStep(2);
        return;
      }
      const criteria = form.criteria
        .split("\n")
        .map((line) => line.trim())
        .filter(Boolean);
      const saved = saveDocument({
        version: 1,
        title: form.title.trim(),
        category: form.category.trim(),
        description: form.description.trim(),
        criteria,
      });
      setDocument(saved.text);
      request({
        title: "Fund task escrow",
        details: `Deposit ${eth(terms.payment)} into escrow on ${deployment.name}.\nReviewer: ${form.reviewer}\nRequired provider bond: ${eth(terms.bond)}. Maximum forfeiture to you: ${eth(terms.cap)}.\nYou can cancel only before provider acceptance and through the acceptance deadline. Accepted work follows the agreed review and timeout rules.`,
        functionName: "createTask",
        args: [
          {
            metadataURI: saved.uri,
            metadataHash: saved.hash,
            criteriaHash: hashText(serializeDocument(criteria)),
            reviewer: form.reviewer,
            acceptanceDeadline: terms.acceptance,
            workDeadline: terms.deadline,
            reviewPeriod: terms.review,
            bondRequirement: terms.bond,
            maxBondForfeiture: terms.cap,
          },
        ],
        value: terms.payment,
        onConfirmed: (receipt) => {
          for (const log of receipt.logs) {
            try {
              const event = decodeEventLog({
                abi: trustBondABI,
                data: log.data,
                topics: log.topics,
              });
              if (event.eventName === "TaskCreated")
                setCreated(event.args.taskId);
            } catch {
              /* Other contract logs do not describe task creation. */
            }
          }
        },
      });
    } catch (error) {
      setError(
        error instanceof Error ? error.message : "Check the task terms.",
      );
    }
  }
  let summary: ReturnType<typeof values> | undefined;
  try {
    if (step === 2) summary = values();
  } catch {}
  return (
    <div className={styles.workspace}>
      <PageHeading
        title="Post a task"
        text="Agree on the work before anyone starts. Your payment stays in escrow until a documented settlement."
      />
      <div className={styles.introduction}>
        <span className={styles.introNumber} aria-hidden="true">01 — 03</span>
        <div>
          <h2>A clear agreement comes first.</h2>
          <p>Define the work, set the terms, then review before funding. Have your checklist and an independent reviewer wallet ready.</p>
        </div>
        <p className={styles.introNote}>Your payment enters escrow only after you confirm the wallet transaction.</p>
      </div>
      <DataState loading={query.isLoading} error={query.error}>
        <WriteGuard>
          {created ? (
            <div className="notice success">
              <h2>Task #{created.toString()} is funded</h2>
              <p>The confirmed contract receipt recorded this task ID.</p>
              <Link className="button primary" href={`/tasks/${created}`}>
                View created task
              </Link>
            </div>
          ) : (
            <>
              <ol className={styles.progress} aria-label={`Step ${step + 1} of 3`}>
                {[
                  "Define the work",
                  "Set the agreement",
                  "Review & fund",
                ].map((label, i) => (
                  <li key={label} className={step === i ? styles.current : i < step ? styles.complete : ""} aria-current={step === i ? "step" : undefined}>
                    <span className={styles.stepNumber} aria-hidden="true">0{i + 1}</span>
                    <span>{label}</span>
                    <small>{step === i ? "Current step" : i < step ? "Completed" : "Up next"}</small>
                  </li>
                ))}
              </ol>
              <form className={`card ${styles.form}`} onSubmit={submit}>
                {step === 0 && (
                  <>
                    <p className={styles.kicker}>Step 01 / Scope</p>
                    <h2>What does good work look like?</h2>
                    <p className={styles.help}>All fields are required. Make the outcome specific enough for your reviewer to assess.</p>
                    <label htmlFor="task-title">Task title</label>
                    <input
                      id="task-title"
                      required
                      maxLength={120}
                      value={form.title}
                      onChange={(e) => field("title", e.target.value)}
                    />
                    <label htmlFor="category">Category</label>
                    <input
                      id="category"
                      required
                      maxLength={64}
                      value={form.category}
                      onChange={(e) => field("category", e.target.value)}
                    />
                    <label htmlFor="description">Description</label>
                    <textarea
                      id="description"
                      required
                      value={form.description}
                      onChange={(e) => field("description", e.target.value)}
                    />
                    <label htmlFor="criteria">Acceptance checklist</label>
                    <textarea
                      id="criteria"
                      required
                      value={form.criteria}
                      onChange={(e) => field("criteria", e.target.value)}
                      aria-describedby="criteria-help"
                    />
                    <small id="criteria-help">
                      One measurable criterion per line. These exact terms are
                      committed by hash.
                    </small>
                  </>
                )}
                {step === 1 && (
                  <>
                    <p className={styles.kicker}>Step 02 / Terms</p>
                    <h2>Payment, timing, and accountability</h2>
                    <p className={styles.help}>All fields are required. Set the amounts and deadlines the provider will agree to.</p>
                    <h3 className={styles.groupHeading}>Escrow and provider bond</h3>
                    <div className={styles.fields}>
                      {[
                        ["payment", "Payment (ETH)"],
                        ["bond", "Required bond (ETH)"],
                        ["cap", "Maximum forfeiture (ETH)"],
                      ].map(([key, label]) => (
                        <div key={key}>
                          <label htmlFor={key}>{label}</label>
                          <input
                            id={key}
                            inputMode="decimal"
                            required
                            value={form[key as keyof typeof form]}
                            onChange={(e) =>
                              field(key as keyof typeof form, e.target.value)
                            }
                          />
                        </div>
                      ))}
                    </div>
                    <small>
                      Bond and forfeiture may be zero. Forfeited bond is
                      credited to the client, separately from the payment split.
                    </small>
                    <h3 className={styles.groupHeading}>Independent review</h3>
                    <label htmlFor="reviewer">Reviewer address</label>
                    <input
                      id="reviewer"
                      required
                      value={form.reviewer}
                      onChange={(e) => field("reviewer", e.target.value)}
                    />
                    <small>
                      Choose a trusted, independent wallet. The provider accepts
                      this reviewer by accepting the task.
                    </small>
                    <h3 className={styles.groupHeading}>Schedule</h3>
                    <div className={styles.fields}>
                      <div>
                        <label htmlFor="acceptance">Acceptance deadline</label>
                        <input
                          id="acceptance"
                          type="datetime-local"
                          required
                          value={form.acceptance}
                          onChange={(e) => field("acceptance", e.target.value)}
                        />
                      </div>
                      <div>
                        <label htmlFor="deadline">Work deadline</label>
                        <input
                          id="deadline"
                          type="datetime-local"
                          required
                          value={form.deadline}
                          onChange={(e) => field("deadline", e.target.value)}
                        />
                      </div>
                    </div>
                    <small>Dates use your browser&apos;s local timezone.</small>
                    <label htmlFor="review">Review period (hours)</label>
                    <input
                      id="review"
                      required
                      inputMode="numeric"
                      value={form.reviewHours}
                      onChange={(e) => field("reviewHours", e.target.value)}
                    />
                  </>
                )}
                {step === 2 && summary && (
                  <>
                    <p className={styles.kicker}>Step 03 / Final review</p>
                    <h2>Review the agreement</h2>
                    <p className={styles.help}>Check the scope and financial terms before opening your wallet.</p>
                    <div className={styles.scope}>
                    <h3>{form.title}</h3>
                    <p>{form.description}</p>
                    <ul>
                      {form.criteria
                        .split("\n")
                        .filter(Boolean)
                        .map((item, i) => (
                          <li key={i}>{item}</li>
                        ))}
                    </ul>
                    </div>
                    <h3 className={styles.groupHeading}>Funding and agreement terms</h3>
                    <dl className={`facts ${styles.terms}`}>
                      {[
                        ["Escrow payment", eth(summary.payment)],
                        ["Required provider bond", eth(summary.bond)],
                        ["Maximum forfeiture", eth(summary.cap)],
                        ["Accept by", date(summary.acceptance)],
                        ["Work due", date(summary.deadline)],
                        ["Review period", `${form.reviewHours} hours`],
                        ["Network", deployment.name],
                        ["Reviewer", form.reviewer],
                      ].map(([key, value]) => (
                        <div key={key}>
                          <dt>{key}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                    </dl>
                    <p className="notice">
                      Client approval or review timeout pays the provider. Work
                      timeout refunds the client plus the agreed forfeiture cap.
                      A reviewer can split the escrow; after seven days without
                      a decision, a dispute timeout refunds the client and
                      releases bond.
                    </p>
                    <LocalNotice />
                    <p className={styles.fundingNote}>You will deposit <strong>{eth(summary.payment)}</strong> on {deployment.name}. After funding, export the exact task document and share it with your provider and reviewer.</p>
                  </>
                )}
                {error && (
                  <p className="notice error" role="alert">
                    {error}
                  </p>
                )}
                <div className={`form-actions ${styles.actions}`}>
                  {step > 0 ? (
                    <button type="button" onClick={() => setStep(step - 1)}>
                      Back
                    </button>
                  ) : (
                    <Link className="button" href="/tasks">
                      Cancel
                    </Link>
                  )}
                  <button className="primary" disabled={busy}>
                    {step < 2 ? "Continue" : "Fund task"}
                  </button>
                </div>
              </form>
            </>
          )}
          {document && (
            <button
              className="section"
              onClick={() => downloadDocument(document)}
            >
              Export exact task document
            </button>
          )}
        </WriteGuard>
      </DataState>
    </div>
  );
}
