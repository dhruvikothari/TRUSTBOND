"use client";
import { useState, type FormEvent } from "react";
import { useAccount } from "wagmi";
import Link from "next/link";
import { isAddress, type Address as AddressType } from "viem";
import { useProvider, useSnapshot, type Provider } from "../lib/contract";
import {
  amount,
  downloadDocument,
  saveDocument,
  safeURL,
} from "../lib/documents";
import { eth } from "../lib/format";
import { DataState, WriteGuard } from "./data-state";
import { Address, Empty, LocalNotice, PageHeading, TaskCard } from "./ui";
import { DocumentPanel } from "./documents";
import { useTransaction } from "./transactions";
import styles from "./provider-profile.module.css";
export function ProviderDirectory() {
  const query = useSnapshot();
  const [search, setSearch] = useState("");
  const providers =
    query.data?.providers.filter((provider) =>
      `${provider.metadata?.displayName ?? ""} ${provider.metadata?.category ?? ""} ${provider.metadata?.description ?? ""} ${provider.metadata?.capabilities?.join(" ") ?? ""}`
        .toLowerCase()
        .includes(search.toLowerCase()),
    ) ?? [];
  return (
    <>
      <div className={styles.directoryHeading}>
        <PageHeading
          title="Providers with a public record"
          text="Inspect the service, available bond, and recorded outcomes. Reputation is a summary of interactions, not a guarantee."
        />
        <Link className="button primary" href="/providers/me">
          Register as a provider
        </Link>
      </div>
      <div className={styles.searchPanel}>
        <label htmlFor="provider-search">Search providers</label>
        <input
          id="provider-search"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          placeholder="Name, category, description, or capability"
        />
        <p className={styles.searchHint}>Search the service details available in this browser.</p>
      </div>
      <DataState loading={query.isLoading} error={query.error}>
        <div className={styles.resultsHeading}>
          <h2>Provider directory</h2>
          {query.data && <span>{providers.length} matching {providers.length === 1 ? "provider" : "providers"}</span>}
        </div>
        {query.data?.partial && (
          <p className="notice">
            Directory covers the first 100 registered providers. Missing
            metadata cannot be searched.
          </p>
        )}
        <div className={styles.directoryGrid}>
          {providers.map((provider) => (
            <article className={`card ${styles.providerCard}`} key={provider.address}>
              <span className="badge">
                {provider.metadata?.category ?? "Category unavailable"}
              </span>
              <h3 className={styles.providerName}>
                <Link href={`/providers/${provider.address}`}>
                  {provider.metadata?.displayName ?? "Metadata unavailable"}
                </Link>
              </h3>
              <p className="muted">
                {provider.metadata?.description ??
                  "Import this profile document to inspect its service details."}
              </p>
              <div className="tag-list">
                {provider.metadata?.capabilities?.map((tag) => (
                  <span className="badge" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
              <dl className="facts">
                <div>
                  <dt>Available bond</dt>
                  <dd>{eth(provider.totalBond - provider.reservedBond)}</dd>
                </div>
                <div>
                  <dt>Settled tasks</dt>
                  <dd>{provider.tasksCompleted.toString()}</dd>
                </div>
                <div>
                  <dt>Client ratings</dt>
                  <dd>
                    {provider.ratingCount
                      ? `${(Number(provider.ratingSum) / Number(provider.ratingCount)).toFixed(1)} / 5 (${provider.ratingCount})`
                      : "No ratings yet"}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
        {!providers.length && (
          <Empty
            title="No matching providers"
            text="Register a profile, or change your search."
            href="/providers/me"
            label="Register a profile"
          />
        )}
      </DataState>
    </>
  );
}
function ProfileForm({ provider }: { provider?: Provider }) {
  const metadata = provider?.metadata;
  const [form, setForm] = useState({
    name: metadata?.displayName ?? "",
    category: metadata?.category ?? "",
    description: metadata?.description ?? "",
    capabilities: metadata?.capabilities?.join(", ") ?? "",
    response: metadata?.responseTime ?? "",
    uri: "",
  });
  const [error, setError] = useState("");
  const [document, setDocument] = useState("");
  const { request, busy } = useTransaction();
  function submit(event: FormEvent) {
    event.preventDefault();
    setError("");
    try {
      if (
        Object.entries(form).some(
          ([key, value]) => key !== "uri" && !value.trim(),
        )
      )
        throw new Error("Complete every profile field.");
      if (form.uri && !safeURL(form.uri))
        throw new Error(
          "Use an http or https metadata URI, or leave it blank for browser-local storage.",
        );
      const saved = saveDocument(
        {
          version: 1,
          displayName: form.name.trim(),
          category: form.category.trim(),
          description: form.description.trim(),
          capabilities: form.capabilities
            .split(",")
            .map((value) => value.trim())
            .filter(Boolean),
          responseTime: form.response.trim(),
        },
        form.uri,
      );
      setDocument(saved.text);
      request({
        title: provider?.registered
          ? "Update provider profile"
          : "Register provider profile",
        details: `Record your public metadata URI and exact content hash. ${form.uri ? "You must host the exported bytes at the entered URI yourself; this app does not upload them." : "The document is browser-local demo storage and is not permanently hosted."}`,
        functionName: provider?.registered
          ? "updateProvider"
          : "registerProvider",
        args: [saved.uri, saved.hash],
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Check the profile.");
    }
  }
  return (
    <form className={`card ${styles.profileForm}`} onSubmit={submit}>
      <p className={styles.eyebrow}>01 / Service profile</p>
      <h2>
        {provider?.registered
          ? "Edit your service profile"
          : "Register your service profile"}
      </h2>
      <p className="muted">Describe your service in a public document. Registration records its URI and exact content hash.</p>
      {error && (
        <p className="notice error" role="alert">
          {error}
        </p>
      )}
      {[
        ["name", "Display name"],
        ["category", "Service category"],
        ["description", "Profile description"],
        ["capabilities", "Capabilities"],
        ["response", "Response time"],
        ["uri", "Metadata URI (optional)"],
      ].map(([key, label]) => (
        <div key={key}>
          <label htmlFor={`profile-${key}`}>{label}</label>
          <input
            id={`profile-${key}`}
            required={key !== "uri"}
            value={form[key as keyof typeof form]}
            onChange={(event) =>
              setForm({ ...form, [key]: event.target.value })
            }
          />
        </div>
      ))}
      <small>
        Separate capabilities with commas. Keep all personal and confidential
        information out of public documents.
      </small>
      <p className={styles.documentNote}>With a metadata URI, export the document and host the exact bytes at that address yourself. With no URI, export and share the browser-local document; this app does not permanently host it.</p>
      <LocalNotice />
      <div className="row">
        <button className="primary" disabled={busy}>
          {provider?.registered ? "Update profile" : "Register profile"}
        </button>
        {document && (
          <button type="button" onClick={() => downloadDocument(document)}>
            Export exact profile document
          </button>
        )}
      </div>
    </form>
  );
}
export function Credits() {
  const query = useSnapshot();
  const { request, busy } = useTransaction();
  const credits = query.data?.credits ?? 0n;
  if (!credits) return null;
  return (
    <div className="notice">
      <div className="row space">
        <div>
          <strong>{eth(credits)} available to withdraw</strong>
          <br />
          <small>
            Settlement credits are separate from your provider bond.
          </small>
        </div>
        <WriteGuard>
          <button
            disabled={busy}
            onClick={() =>
              request({
                title: "Withdraw your credits",
                details: `Transfer your full ${eth(credits)} credit balance to the connected wallet. Only your own credit can be withdrawn.`,
                functionName: "withdrawCredits",
              })
            }
          >
            Withdraw credits
          </button>
        </WriteGuard>
      </div>
    </div>
  );
}
export function MyProvider() {
  const { address } = useAccount();
  const query = useProvider(address);
  return (
    <>
      <div className={styles.workspaceIntro}>
        <PageHeading
          title="Your provider workspace"
          text="Put a clear service profile and a refundable bond behind your commitments."
        />
      </div>
      <WriteGuard>
        <DataState loading={query.isLoading} error={query.error}>
          <Credits />
          <div className={styles.workspaceGrid}>
            <ProfileForm
              key={query.data?.metadataHash ?? address}
              provider={query.data}
            />
            {query.data?.registered && <BondPanel provider={query.data} />}
          </div>
          {address && (
            <p className="section">
              <Link href={`/providers/${address}`}>
                View your public profile and task history →
              </Link>
            </p>
          )}
        </DataState>
      </WriteGuard>
    </>
  );
}
function BondPanel({ provider }: { provider: Provider }) {
  const [value, setValue] = useState("");
  const [error, setError] = useState("");
  const { request, busy } = useTransaction();
  const available = provider.totalBond - provider.reservedBond;
  function act(withdraw: boolean) {
    try {
      setError("");
      const wei = amount(value, true);
      if (withdraw && wei > available)
        throw new Error(
          "You cannot withdraw reserved bond. Enter no more than your available balance.",
        );
      request({
        title: withdraw ? "Withdraw available bond" : "Deposit refundable bond",
        details: withdraw
          ? `Transfer ${eth(wei)} of unreserved bond to your wallet. Reserved bond stays locked until its tasks settle.`
          : `Lock ${eth(wei)} as your refundable provider bond. Accepted tasks reserve their required portion, which cannot be withdrawn while active.`,
        functionName: withdraw ? "withdrawBond" : "depositBond",
        args: withdraw ? [wei] : [],
        value: withdraw ? 0n : wei,
      });
    } catch (error) {
      setError(error instanceof Error ? error.message : "Invalid bond amount.");
    }
  }
  return (
    <section className={`card ${styles.bondPanel}`}>
      <p className={styles.eyebrow}>02 / Provider bond</p>
      <h2>Your bond, clearly accounted for</h2>
      <dl className="facts">
        {[
          ["Total bond", provider.totalBond],
          ["Reserved for tasks", provider.reservedBond],
          ["Available to withdraw", available],
        ].map(([label, value]) => (
          <div key={String(label)}>
            <dt>{label.toString()}</dt>
            <dd>{eth(value as bigint)}</dd>
          </div>
        ))}
      </dl>
      <p className={styles.bondConsequence}>Deposits lock test ETH as your provider bond. Accepted tasks reserve their required portion until settlement. Withdrawals transfer only unreserved bond to your wallet.</p>
      <label htmlFor="bond-amount">Bond amount (ETH)</label>
      <input
        id="bond-amount"
        inputMode="decimal"
        value={value}
        onChange={(event) => setValue(event.target.value)}
      />
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
      <div className="row section">
        <button className="primary" disabled={busy} onClick={() => act(false)}>
          Deposit bond
        </button>
        {available > 0n && (
          <button disabled={busy} onClick={() => act(true)}>
            Withdraw available bond
          </button>
        )}
      </div>
      <p className="muted section">
        Only unreserved bond can be withdrawn. Each task states its maximum
        forfeiture before acceptance.
      </p>
    </section>
  );
}
export function PublicProvider({ address: raw }: { address: string }) {
  const address = isAddress(raw) ? (raw as AddressType) : undefined;
  const query = useProvider(address);
  const snapshot = useSnapshot();
  const own = useAccount().address?.toLowerCase() === address?.toLowerCase();
  const profile = query.data;
  if (!address)
    return (
      <Empty
        title="Invalid provider address"
        text="Use a complete Ethereum address."
        href="/providers"
        label="Browse providers"
      />
    );
  return (
    <>
      <PageHeading
        title={profile?.metadata?.displayName ?? "Provider profile"}
        text="A transparent record of the service, bond, and task outcomes."
      />
      <DataState loading={query.isLoading} error={query.error}>
        {profile?.registered ? (
          <>
            <div className={`card ${styles.publicProfile}`}>
              <div className="row space">
                <Address value={address} />
                {own && (
                  <Link className="button" href="/providers/me">
                    Edit profile & manage bond
                  </Link>
                )}
              </div>
              <p className="muted section">{profile.metadataStatus}</p>
              <h2>{profile.metadata?.category ?? "Metadata unavailable"}</h2>
              <p>
                {profile.metadata?.description ??
                  "Import the exact profile document below to inspect service details."}
              </p>
              <div className="tag-list">
                {profile.metadata?.capabilities?.map((tag) => (
                  <span className="badge" key={tag}>
                    {tag}
                  </span>
                ))}
              </div>
              <p className="muted section">
                Response estimate:{" "}
                {profile.metadata?.responseTime ?? "Unavailable"}
              </p>
              <h2 className={styles.recordHeading}>Bond and client ratings</h2>
              <div className={`stats ${styles.profileStats}`}>
                {[
                  ["Total bond", eth(profile.totalBond)],
                  ["Reserved bond", eth(profile.reservedBond)],
                  [
                    "Available bond",
                    eth(profile.totalBond - profile.reservedBond),
                  ],
                  [
                    "Client ratings",
                    profile.ratingCount
                      ? `${(Number(profile.ratingSum) / Number(profile.ratingCount)).toFixed(1)} / 5 (${profile.ratingCount})`
                      : "No ratings yet",
                  ],
                ].map(([label, value]) => (
                  <div className="stat" key={label}>
                    <strong>{value}</strong>
                    <span>{label}</span>
                  </div>
                ))}
              </div>
              <h2 className={styles.recordHeading}>Recorded outcomes</h2>
              <dl className={`facts ${styles.reputationFacts}`}>
                {[
                  ["Tasks accepted", profile.tasksAccepted],
                  ["Settled tasks", profile.tasksCompleted],
                  ["On-time submissions", profile.onTimeCompletions],
                  ["Explicit client approvals", profile.clientApprovals],
                  ["Reviewer decisions: won", profile.disputesWon],
                  ["Reviewer decisions: lost", profile.disputesLost],
                  ["Reviewer decisions: split", profile.disputesSplit],
                ].map(([label, value]) => (
                  <div key={String(label)}>
                    <dt>{label.toString()}</dt>
                    <dd>{value.toString()}</dd>
                  </div>
                ))}
              </dl>
              <p className="muted section">
                Reputation records on-chain interactions. Settled tasks include
                timeout outcomes. One immutable client rating can be left per
                settled task. These counters do not guarantee future quality.
              </p>
            </div>
            <div className={`section ${styles.profileDocument}`}>
              <DocumentPanel
                title="Profile document"
                uri={profile.metadataURI}
                hash={profile.metadataHash}
              />
            </div>
            <section className={styles.history}>
              <h2>Recorded task history</h2>
              {snapshot.data?.partial && (
                <p className="notice">
                  History covers the most recent 100 tasks.
                </p>
              )}
              <div className="grid">
                {snapshot.data?.tasks
                  .filter(
                    (task) =>
                      task.provider.toLowerCase() === address.toLowerCase(),
                  )
                  .map((task) => (
                    <TaskCard key={task.id.toString()} task={task} />
                  ))}
              </div>
            </section>
          </>
        ) : (
          <Empty
            title="Provider not registered"
            text="This address has no provider profile in the configured contract."
            href="/providers"
            label="Browse registered providers"
          />
        )}
      </DataState>
    </>
  );
}
