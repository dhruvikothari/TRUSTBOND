import { createConfig, http, injected } from "wagmi";
import { anvil, sepolia } from "wagmi/chains";
import { deployments } from "./deployments";
export const walletConfig = createConfig({
  chains: [anvil, sepolia],
  connectors: [injected()],
  transports: {
    [anvil.id]: http(deployments[31337].rpc),
    [sepolia.id]: http(deployments[11155111].rpc),
  },
  ssr: true,
});
