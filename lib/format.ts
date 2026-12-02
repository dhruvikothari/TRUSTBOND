import { formatEther } from "viem";
export const eth = (wei: bigint) => `${formatEther(wei)} ETH`;
export const short = (value: string) =>
  value.length > 16 ? `${value.slice(0, 6)}…${value.slice(-4)}` : value;
export const date = (seconds: bigint) =>
  seconds === 0n ? "—" : new Date(Number(seconds) * 1000).toLocaleString();
export const states = [
  "Open",
  "Accepted",
  "Submitted",
  "Disputed",
  "Settled",
  "Expired",
  "Cancelled",
] as const;
export const reasons = [
  "None",
  "Client approval",
  "Review timeout",
  "Reviewer decision",
  "Work timeout",
  "Dispute timeout",
  "Expiry",
  "Cancellation",
];
