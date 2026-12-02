"use client";
import {
  createPublicClient,
  http,
  type ContractFunctionReturnType,
  type Hex,
} from "viem";
import { anvil, sepolia } from "viem/chains";
import { useQuery } from "@tanstack/react-query";
import { useAccount } from "wagmi";
import { trustBondABI } from "./abi";
import { configuredChain, deployment, scanStart } from "./deployments";
import { observeBlock, type BlockObservation } from "./clock";
import { readLocalDocument, type Metadata } from "./documents";
export const publicClient = createPublicClient({
  chain: configuredChain === 31337 ? anvil : sepolia,
  transport: http(deployment.rpc),
});
export type Task = ContractFunctionReturnType<
  typeof trustBondABI,
  "view",
  "getTask"
> & { id: bigint; metadata?: Metadata; metadataStatus: string };
export type Provider = ContractFunctionReturnType<
  typeof trustBondABI,
  "view",
  "getProvider"
> & { address: Hex; metadata?: Metadata; metadataStatus: string };
export type ChainEvent = {
  name: string;
  args: Record<string, unknown>;
  hash: Hex;
  actor: Hex;
  block: bigint;
  timestamp: bigint;
  index: number;
};
let lastObservation: BlockObservation | undefined;
export async function loadSnapshot(account?: Hex) {
  if (!deployment.address)
    throw new Error("Contract deployment is not configured.");
  const contract = { abi: trustBondABI, address: deployment.address };
  const block = await publicClient.getBlock();
  const observation = observeBlock(lastObservation, block.number, Date.now());
  lastObservation = observation;
  const snapshotContract = { ...contract, blockNumber: block.number };
  const [taskCount, providerCount, credits] = await Promise.all([
    publicClient.readContract({
      ...snapshotContract,
      functionName: "taskCount",
    }),
    publicClient.readContract({
      ...snapshotContract,
      functionName: "providerCount",
    }),
    account
      ? publicClient.readContract({
          ...snapshotContract,
          functionName: "credits",
          args: [account],
        })
      : Promise.resolve(0n),
  ]);
  const ids: bigint[] = [];
  for (let id = scanStart(taskCount, 100n); id <= taskCount; id++) ids.push(id);
  const tasks = await Promise.all(
    ids.map(async (id) => {
      const task = await publicClient.readContract({
        ...contract,
        functionName: "getTask",
        args: [id],
        blockNumber: block.number,
      });
      const document = readLocalDocument(task.metadataURI, task.metadataHash);
      return {
        ...task,
        id,
        metadata: document.metadata,
        metadataStatus: document.status,
      };
    }),
  );
  const addresses = await Promise.all(
    Array.from(
      { length: Number(providerCount > 100n ? 100n : providerCount) },
      (_, i) =>
        publicClient.readContract({
          ...contract,
          functionName: "providerAt",
          args: [BigInt(i)],
          blockNumber: block.number,
        }),
    ),
  );
  const providers = await Promise.all(
    addresses.map(async (address) => {
      const provider = await publicClient.readContract({
        ...contract,
        functionName: "getProvider",
        args: [address],
        blockNumber: block.number,
      });
      const document = readLocalDocument(
        provider.metadataURI,
        provider.metadataHash,
      );
      return {
        ...provider,
        address,
        metadata: document.metadata,
        metadataStatus: document.status,
      };
    }),
  );
  const ownProvider = account
    ? await publicClient.readContract({
        ...contract,
        functionName: "getProvider",
        args: [account],
        blockNumber: block.number,
      })
    : undefined;
  return {
    tasks,
    providers,
    taskCount,
    providerCount,
    credits,
    ownProvider,
    now: block.timestamp,
    observedAt: observation.observedAt,
    block: block.number,
    partial: taskCount > 100n || providerCount > 100n,
  };
}
export function useSnapshot() {
  const { address } = useAccount();
  return useQuery({
    queryKey: [
      "trustbond",
      "snapshot",
      configuredChain,
      deployment.address,
      address,
    ],
    queryFn: () => loadSnapshot(address),
    enabled: !!deployment.address,
    refetchInterval: 6000,
  });
}
export function useTask(id: bigint | undefined) {
  return useQuery({
    queryKey: [
      "trustbond",
      "task",
      configuredChain,
      deployment.address,
      id?.toString(),
    ],
    queryFn: async () => {
      if (!deployment.address || !id) throw new Error("Unknown task ID.");
      const task = await publicClient.readContract({
        abi: trustBondABI,
        address: deployment.address,
        functionName: "getTask",
        args: [id],
      });
      const document = readLocalDocument(task.metadataURI, task.metadataHash);
      return {
        ...task,
        id,
        metadata: document.metadata,
        metadataStatus: document.status,
      };
    },
    enabled: !!deployment.address && !!id,
    retry: false,
    refetchInterval: 6000,
  });
}
export function useEvents() {
  return useQuery({
    queryKey: ["trustbond", "events", configuredChain, deployment.address],
    enabled: !!deployment.address,
    queryFn: async () => {
      if (!deployment.address) throw new Error("Missing deployment.");
      const latest = await publicClient.getBlockNumber();
      const start =
        latest > 30000n && latest - 30000n > deployment.deploymentBlock
          ? latest - 30000n
          : deployment.deploymentBlock;
      const logs = [];
      for (let from = start; from <= latest; from += 1000n) {
        const to = from + 999n > latest ? latest : from + 999n;
        logs.push(
          ...(await publicClient.getContractEvents({
            abi: trustBondABI,
            address: deployment.address,
            fromBlock: from,
            toBlock: to,
          })),
        );
      }
      const timestamps = new Map<bigint, bigint>();
      await Promise.all(
        [...new Set(logs.map((log) => log.blockNumber))].map(async (number) => {
          timestamps.set(
            number,
            (await publicClient.getBlock({ blockNumber: number })).timestamp,
          );
        }),
      );
      const actors = new Map<Hex, Hex>();
      await Promise.all(
        [...new Set(logs.map((log) => log.transactionHash))].map(async (hash) => {
          actors.set(hash, (await publicClient.getTransaction({ hash })).from);
        }),
      );
      const events: ChainEvent[] = logs.map((log) => ({
        name: log.eventName,
        args: log.args as Record<string, unknown>,
        hash: log.transactionHash,
        actor: actors.get(log.transactionHash)!,
        block: log.blockNumber,
        timestamp: timestamps.get(log.blockNumber)!,
        index: log.logIndex,
      }));
      return {
        events: events.reverse(),
        partial: start > deployment.deploymentBlock,
      };
    },
    refetchInterval: 12000,
  });
}
export function useProvider(address: Hex | undefined) {
  return useQuery({
    queryKey: [
      "trustbond",
      "provider",
      configuredChain,
      deployment.address,
      address,
    ],
    enabled: !!address && !!deployment.address,
    queryFn: async () => {
      if (!address || !deployment.address)
        throw new Error("Invalid provider address.");
      const profile = await publicClient.readContract({
        abi: trustBondABI,
        address: deployment.address,
        functionName: "getProvider",
        args: [address],
      });
      const document = readLocalDocument(
        profile.metadataURI,
        profile.metadataHash,
      );
      return {
        ...profile,
        address,
        metadata: document.metadata,
        metadataStatus: document.status,
      };
    },
    refetchInterval: 6000,
  });
}
