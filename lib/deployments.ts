import { isAddress, zeroAddress, type Address } from "viem";
export function deploymentAddress(
  value: string | undefined,
): Address | undefined {
  return value && isAddress(value) && value.toLowerCase() !== zeroAddress
    ? value
    : undefined;
}
export const scanStart = (count: bigint, limit: bigint) =>
  count >= limit ? count - limit + 1n : 1n;
type Deployment = {
  address?: Address;
  deploymentBlock: bigint;
  name: string;
  rpc: string;
  explorer?: string;
};
const block = (value: string | undefined) =>
  value && /^\d+$/.test(value) ? BigInt(value) : 0n;
export const deployments: Record<31337 | 11155111, Deployment> = {
  31337: {
    address: deploymentAddress(process.env.NEXT_PUBLIC_ANVIL_CONTRACT_ADDRESS),
    deploymentBlock: block(process.env.NEXT_PUBLIC_ANVIL_DEPLOYMENT_BLOCK),
    name: "Anvil local demo",
    rpc: process.env.NEXT_PUBLIC_ANVIL_RPC_URL || "http://127.0.0.1:8545",
  },
  11155111: {
    address: deploymentAddress(
      process.env.NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS,
    ),
    deploymentBlock: block(process.env.NEXT_PUBLIC_SEPOLIA_DEPLOYMENT_BLOCK),
    name: "Sepolia",
    rpc:
      process.env.NEXT_PUBLIC_SEPOLIA_RPC_URL ||
      "https://ethereum-sepolia-rpc.publicnode.com",
    explorer: "https://sepolia.etherscan.io",
  },
};
export const configurationError =
  process.env.NEXT_PUBLIC_CHAIN_ID &&
  !["31337", "11155111"].includes(process.env.NEXT_PUBLIC_CHAIN_ID)
    ? "NEXT_PUBLIC_CHAIN_ID must be 31337 (Anvil) or 11155111 (Sepolia)."
    : undefined;
export const configuredChain =
  process.env.NEXT_PUBLIC_CHAIN_ID === "11155111" ? 11155111 : 31337;
export const deployment = deployments[configuredChain];
