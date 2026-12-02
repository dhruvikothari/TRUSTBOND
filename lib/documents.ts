import { keccak256, parseEther, toBytes, type Hex } from "viem";
export function amount(value: string, positive = false): bigint {
  if (!/^\d+(\.\d{1,18})?$/.test(value))
    throw new Error("Enter an ETH decimal with at most 18 decimal places.");
  const wei = parseEther(value);
  if (positive && wei === 0n)
    throw new Error("Payment must be greater than zero.");
  return wei;
}
export function basisPoints(value: string): number {
  if (!/^\d+(\.\d{1,2})?$/.test(value))
    throw new Error("Use a percentage with at most two decimal places.");
  const [whole, fraction = ""] = value.split(".");
  const result = BigInt(whole) * 100n + BigInt(fraction.padEnd(2, "0"));
  if (result > 10000n)
    throw new Error("Percentage must be between zero and 100.");
  return Number(result);
}
export function settlement(payment: bigint, bps: number, forfeiture: bigint) {
  if (
    !Number.isInteger(bps) ||
    bps < 0 ||
    bps > 10000 ||
    payment < 0n ||
    forfeiture < 0n
  )
    throw new Error("Invalid settlement.");
  const provider = (payment * BigInt(bps)) / 10000n;
  return { provider, client: payment - provider, forfeiture };
}
export const hashText = (text: string): Hex => keccak256(toBytes(text));
export const serializeDocument = (document: object): string =>
  JSON.stringify(document);
export const verifyDocument = (text: string, hash: Hex): boolean =>
  hashText(text).toLowerCase() === hash.toLowerCase();
export function safeURL(reference: string): string | undefined {
  try {
    const url = new URL(reference);
    return ["http:", "https:"].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
export type Metadata = {
  version?: number;
  title?: string;
  category?: string;
  description?: string;
  criteria?: string[];
  displayName?: string;
  capabilities?: string[];
  responseTime?: string;
  reason?: string;
  references?: string;
  explanation?: string;
};
export function saveDocument(document: object, externalURI = "") {
  const text = serializeDocument(document),
    hash = hashText(text);
  localStorage.setItem(`trustbond:${hash}`, text);
  return { uri: externalURI.trim() || `local://${hash}`, hash, text };
}
export function readLocalDocument(
  uri: string,
  hash: Hex,
): { metadata?: Metadata; status: string; text?: string } {
  const text = localStorage.getItem(`trustbond:${hash}`);
  if (text === null)
    return {
      status: uri.startsWith("local://")
        ? "Metadata unavailable in this browser."
        : "External reference: import exact bytes to verify.",
    };
  if (!verifyDocument(text, hash))
    return { status: "Commitment mismatch: these bytes are not trusted." };
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed))
      return { status: "Document is not a metadata object.", text };
    const source = parsed as Record<string, unknown>,
      metadata: Metadata = {};
    for (const key of [
      "title",
      "category",
      "description",
      "displayName",
      "responseTime",
      "reason",
      "references",
      "explanation",
    ] as const)
      if (typeof source[key] === "string") metadata[key] = source[key];
    for (const key of ["criteria", "capabilities"] as const)
      if (
        Array.isArray(source[key]) &&
        source[key].every((item: unknown) => typeof item === "string")
      )
        metadata[key] = source[key];
    return { metadata, status: "Commitment matches exact stored bytes.", text };
  } catch {
    return { status: "Document bytes match, but JSON is invalid.", text };
  }
}
export function downloadDocument(
  text: string,
  filename = "trustbond-document.json",
) {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" }),
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}
export function importDocument(text: string, hash: Hex) {
  if (!verifyDocument(text, hash))
    throw new Error(
      "The imported bytes do not match this on-chain commitment.",
    );
  localStorage.setItem(`trustbond:${hash}`, text);
}
