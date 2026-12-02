"use client";
import {
  createContext,
  useContext,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import { useAccount, useSendTransaction } from "wagmi";
import { useQueryClient } from "@tanstack/react-query";
import {
  BaseError,
  encodeFunctionData,
  type ContractFunctionName,
  type TransactionReceipt,
} from "viem";
import { trustBondABI } from "../lib/abi";
import { publicClient } from "../lib/contract";
import { assertSigningAccount, waitForActionReceipt } from "../lib/transaction";
import { configuredChain, deployment } from "../lib/deployments";
type Request = {
  origin?: `0x${string}`;
  title: string;
  details: string;
  functionName: ContractFunctionName<
    typeof trustBondABI,
    "payable" | "nonpayable"
  >;
  args?: readonly unknown[];
  value?: bigint;
  onConfirmed?: (receipt: TransactionReceipt) => void;
};
const Context = createContext<{
  request: (value: Request) => void;
  busy: boolean;
}>({ request: () => {}, busy: false });
export const useTransaction = () => useContext(Context);
export function TxLink({ hash }: { hash: string }) {
  return deployment.explorer ? (
    <a
      className="hash"
      href={`${deployment.explorer}/tx/${hash}`}
      target="_blank"
      rel="noreferrer"
    >
      {hash} ↗
    </a>
  ) : (
    <span className="hash" title="Anvil has no configured public explorer">
      {hash}
    </span>
  );
}
export function TransactionProvider({ children }: { children: ReactNode }) {
  const { address, chainId } = useAccount();
  const { sendTransactionAsync } = useSendTransaction();
  const query = useQueryClient();
  const [request, setRequest] = useState<Request>();
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState("");
  const [hash, setHash] = useState<string>();
  const [error, setError] = useState("");
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    if (request) dialog.current?.showModal();
    else dialog.current?.close();
  }, [request]);
  async function confirm() {
    if (!request) return;
    const current = request;
    setRequest(undefined);
    setError("");
    setHash(undefined);
    setBusy(true);
    setStatus("Waiting for your wallet…");
    try {
      if (!address) throw new Error("Connect your wallet first.");
      assertSigningAccount(current.origin, address);
      if (chainId !== configuredChain)
        throw new Error(`Switch your wallet to ${deployment.name}.`);
      if (!deployment.address)
        throw new Error("Configure a contract deployment first.");
      const data = encodeFunctionData({
        abi: trustBondABI,
        functionName: current.functionName,
        args: current.args as never,
      });
      const transaction = await sendTransactionAsync({
        account: current.origin,
        to: deployment.address,
        data,
        value: current.value ?? 0n,
        chainId: configuredChain,
      });
      setHash(transaction);
      setStatus("Transaction pending. Waiting for an on-chain receipt…");
      const receipt = await waitForActionReceipt(
        (parameters) => publicClient.waitForTransactionReceipt(parameters),
        transaction,
        setHash,
      );
      setStatus("Transaction confirmed.");
      try {
        await query.invalidateQueries({ queryKey: ["trustbond"] });
        current.onConfirmed?.(receipt);
        setStatus("Transaction confirmed. On-chain data refreshed.");
      } catch {
        setStatus(
          "Transaction confirmed. Follow-up display refresh failed; reload to inspect the on-chain record.",
        );
      }
    } catch (error) {
      setStatus("");
      setError(
        error instanceof BaseError
          ? error.shortMessage
          : error instanceof Error
            ? error.message
            : "Transaction failed.",
      );
    } finally {
      setBusy(false);
    }
  }
  return (
    <Context.Provider
      value={{
        request: (value) => {
          if (!busy) setRequest({ ...value, origin: address });
        },
        busy,
      }}
    >
      {(status || error) && (
        <div
          className={`notice tx-banner ${error ? "error" : busy ? "" : "success"}`}
          role={error ? "alert" : "status"}
        >
          <strong>{error || status}</strong>
          {hash && <TxLink hash={hash} />}
        </div>
      )}
      {children}
      <dialog
        ref={dialog}
        onCancel={() => setRequest(undefined)}
        aria-labelledby="transaction-title"
      >
        <h2 id="transaction-title">{request?.title}</h2>
        <p>{request?.details}</p>
        <p className="muted">
          Network: {deployment.name}. This creates a real on-chain transaction
          using test ETH. Review the wallet request before signing.
        </p>
        <div className="row">
          <button onClick={() => setRequest(undefined)}>Go back</button>
          <button className="primary" onClick={confirm}>
            Confirm transaction
          </button>
        </div>
      </dialog>
    </Context.Provider>
  );
}
