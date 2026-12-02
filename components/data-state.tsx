"use client";
import type { ReactNode } from "react";
import Link from "next/link";
import { useAccount } from "wagmi";
import {
  configuredChain,
  deployment,
  configurationError,
} from "../lib/deployments";
import { Loading } from "./ui";
export function DataState({
  loading,
  error,
  children,
}: {
  loading: boolean;
  error: Error | null;
  children: ReactNode;
}) {
  if (configurationError)
    return (
      <div className="notice error" role="alert">
        {configurationError}
      </div>
    );
  if (!deployment.address)
    return (
      <div className="notice">
        <h2>Connect a contract deployment</h2>
        <p>
          Set{" "}
          {configuredChain === 31337
            ? "NEXT_PUBLIC_ANVIL_CONTRACT_ADDRESS"
            : "NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS"}{" "}
          and its deployment block in <code>.env.local</code>, then restart the
          frontend. Start Anvil and deploy TrustBond first for a local demo.
        </p>
        <Link href="/about">Understand the architecture →</Link>
      </div>
    );
  if (loading) return <Loading />;
  if (error)
    return (
      <div className="notice error" role="alert">
        <h2>On-chain data could not load</h2>
        <p>{error.message.split("\n")[0]}</p>
        <p>
          Check that the configured RPC and deployment belong to the selected
          chain.
        </p>
      </div>
    );
  return <>{children}</>;
}
export function WriteGuard({ children }: { children: ReactNode }) {
  const { isConnected, chainId } = useAccount();
  if (!isConnected)
    return (
      <div className="notice">
        Connect your wallet using the header to continue. Public on-chain
        records remain available without a wallet.
      </div>
    );
  if (chainId !== configuredChain)
    return (
      <div className="notice error">
        Your wallet is on another network. Switch to {deployment.name} using the
        header.
      </div>
    );
  return <>{children}</>;
}
