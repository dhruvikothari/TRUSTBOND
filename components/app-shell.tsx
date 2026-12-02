"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { useAccount, useConnect, useDisconnect, useSwitchChain } from "wagmi";
import { configuredChain, deployment } from "../lib/deployments";
import { short } from "../lib/format";
export function WalletControl() {
  const { address, chainId, isConnected } = useAccount();
  const { connect, connectors, isPending, error } = useConnect();
  const { disconnect } = useDisconnect();
  const { switchChain, error: switchError } = useSwitchChain();
  return (
    <div className="wallet-control">
      <div className="wallet">
        <span className="badge network-label">{deployment.name}</span>
        {!isConnected ? (
          <button
            disabled={isPending}
            onClick={() => connect({ connector: connectors[0] })}
          >
            {isPending ? "Connecting…" : "Connect wallet"}
          </button>
        ) : chainId !== configuredChain ? (
          <button
            className="danger"
            onClick={() => switchChain({ chainId: configuredChain })}
          >
            Switch to {deployment.name}
          </button>
        ) : (
          <button
            title={`${address} · Disconnect wallet`}
            onClick={() => disconnect()}
          >
            {short(address!)}
          </button>
        )}
      </div>
      {(error || switchError) && (
        <small role="alert">
          {(error || switchError)?.message.split("\n")[0]}
        </small>
      )}
    </div>
  );
}
export function Header() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return (
    <>
      <header className="header">
        <div className="header-inner">
          <Link className="brand" href="/">
            <span className="brand-mark" aria-hidden="true" />
            TrustBond
          </Link>
          <button
            className="menu copy"
            aria-expanded={open}
            aria-controls="main-navigation"
            onClick={() => setOpen(!open)}
          >
            Menu
          </button>
          <nav
            id="main-navigation"
            aria-label="Main navigation"
            className={`nav ${open ? "open" : ""}`}
          >
            {[
              ["/", "Dashboard"],
              ["/tasks", "Tasks"],
              ["/providers", "Providers"],
              ["/disputes", "Disputes"],
              ["/activity", "Activity"],
              ["/about", "About"],
            ].map(([href, label]) => (
              <Link
                key={href}
                href={href}
                aria-current={path === href ? "page" : undefined}
                onClick={() => setOpen(false)}
              >
                {label}
              </Link>
            ))}
          </nav>
          <WalletControl />
        </div>
      </header>
      <div className="test-banner">
        Test ETH only · {deployment.name} · Semester project
      </div>
    </>
  );
}
export function Footer() {
  return (
    <footer>
      <span>TrustBond · Accountable work, recorded clearly.</span>
      <span>
        Testnet only. Blockchain records agreements; people assess the work.
      </span>
    </footer>
  );
}
