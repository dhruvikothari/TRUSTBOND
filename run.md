# TrustBond: run and navigation guide

TrustBond is a semester-project application for agreements about AI and automated service work. A client funds a task, a provider commits a refundable bond and submits a result, and the client approves or disputes it. The named reviewer may settle a dispute using a payment split and capped bond forfeiture. The contract records money, roles, commitments, state changes, and outcomes; people assess whether the work is good. **Use test ETH only.**

## Project progress

| Area | Current status |
| --- | --- |
| Smart contract, local Anvil deployment, ten-route UI, and responsive redesign | Implemented and verified locally |
| Frontend tests, typecheck, lint, production build, Foundry tests, and fresh-chain browser lifecycle | Passed in the final local verification; commands and evidence are below |
| Sepolia deployment and real MetaMask extension demonstration | Not performed or verified |
| Formal smart-contract security audit and production launch | Not performed |

The last verified production run passed **58/58 frontend tests**, **27/27 Foundry tests**, and **8/8 Playwright tests**. An independent verifier checked ten successful lifecycle receipts and the exact escrow, bond, withdrawal, and rating results. The detailed evidence is in `.scratch/trustbond-ui-redesign/checkpoints/phase-05-verification.md` and `phase-05-final-independent.md`. This status describes the local testnet demo, not a live public deployment.

## Start the local application

Run commands from the repository root. The examples use the normal `forge`, `anvil`, and `cast` commands. This workspace also has local Foundry binaries under `.scratch/trustbond-build/checkpoints/` if those commands are not on `PATH`; a fresh checkout must install Foundry separately. To use the existing binaries on this workspace, run:

```sh
export PATH="$PWD/.scratch/trustbond-build/checkpoints:$PATH"
```

If Foundry cannot find Solidity 0.8.38 on this machine, add `--use "$PWD/.scratch/trustbond-build/checkpoints/solc-0.8.38"` to its `build`, `test`, or `script` command. A clean installation can instead let Foundry download the pinned compiler.

### 1. Prepare tools and dependencies

Install Node.js 26, npm, Foundry, and MetaMask for a manual wallet demo. On this machine, the default shell can select Node.js 18, which is too old for the verified setup. Check versions before running npm:

```sh
node --version
npm --version
forge --version
npm ci
forge build
forge test
```

Select Node.js 26 with your version manager if needed. On the machine used for final verification, this command selects the installed Node.js 26 binary for one shell:

```sh
export PATH="$HOME/.nvm/versions/node/v26.12.0/bin:$PATH"
node --version
```

`npm ci` installs the lockfile-pinned web packages and OpenZeppelin contracts used by Foundry. `foundry.toml` pins Solidity 0.8.38. A clean Foundry build may download that compiler.

### 2. Start a disposable local chain

In terminal A, keep Anvil running:

```sh
anvil --chain-id 31337 --block-time 2
```

The accounts printed by Anvil are disposable demo accounts. Never reuse their keys or seed phrase on a public network. Do not reset a chain while someone is using its task history.

### 3. Deploy the contract

In terminal B, inspect Anvil's unlocked account addresses, then deploy with one of them:

```sh
cast rpc eth_accounts --rpc-url http://127.0.0.1:8545
forge script script/Deploy.s.sol:Deploy --rpc-url http://127.0.0.1:8545 --broadcast --unlocked --sender <ANVIL_ADDRESS>
```

Use the contract address and deployment transaction hash printed by Foundry. Inspect the receipt to obtain the actual deployment block:

```sh
cast receipt <DEPLOYMENT_TX_HASH> --rpc-url http://127.0.0.1:8545
```

The recorded final demo deployed at `0x5FbDB2315678afecb367f032d93F642f64180aa3` in block 4 of its **disposable** chain. That address or block may change after restarting or redeploying Anvil; always use the current receipt.

### 4. Configure and run Next.js

If `.env.local` does not already exist, copy `.env.example` to it. Fill the current Anvil contract address and deployment block. Keep private keys out of this file; on an existing demo, preserve its current configuration instead of overwriting it.

```sh
test -f .env.local || cp .env.example .env.local
```

```dotenv
NEXT_PUBLIC_CHAIN_ID=31337
NEXT_PUBLIC_ANVIL_CONTRACT_ADDRESS=<CURRENT_CONTRACT_ADDRESS>
NEXT_PUBLIC_ANVIL_DEPLOYMENT_BLOCK=<CURRENT_DEPLOYMENT_BLOCK>
NEXT_PUBLIC_ANVIL_RPC_URL=http://127.0.0.1:8545
```

In terminal C, start the frontend and open `http://127.0.0.1:3000`:

```sh
npm run dev
```

The production alternative is `npm run build` followed by `npm run start`. Stop the development server before building because both commands use the same `.next` output. Restart Next.js whenever a `NEXT_PUBLIC_` value changes. If the deployment address is missing, the UI shows setup guidance and disables writes.

For manual signing, add a MetaMask network with RPC `http://127.0.0.1:8545` and chain ID `31337`, then import **three distinct disposable Anvil accounts** for provider, client, and reviewer. The automated Playwright wallet is a test-only injected wallet; its passing result does not establish that a real MetaMask extension was tested.

## Navigate the application

The header links to Dashboard, Tasks, Providers, Disputes, Activity, and About. On narrow screens, select **Menu** first. The header also shows the current network and wallet. Task creation, provider management, and individual records are reached through buttons and links within pages.

| Page | Route | What to do there |
| --- | --- | --- |
| Dashboard | `/` | See real task/provider counts, the agreement flow, and entry points to post a task or register as a provider. |
| Task agreements | `/tasks` | Search, filter, sort, and open task records; use **Post a task** for creation. |
| Post a task | `/tasks/new` | As client, define work, set payment/bond/reviewer/deadlines, review, and fund through the wallet. |
| Task workspace | `/tasks/<id>` | Read the state, exact amounts, deadlines, parties, documents, evidence, settlement, timeline, and eligible next action. |
| Provider directory | `/providers` | Search public provider records and open a profile; use the management link for your own workspace. |
| My provider workspace | `/providers/me` | Connect a wallet to register/update a profile, deposit/withdraw available bond, and see bond balances. |
| Public provider record | `/providers/<address>` | Read the provider's public service details, bond, raw reputation counters, and task history. |
| Disputes | `/disputes` | With a connected wallet, find disputes involving you as client, provider, or assigned reviewer; open the task to act. |
| Activity | `/activity` | Filter contract events, inspect the transaction sender and event values, and follow task/provider links. |
| About | `/about` | Read the architecture, local-document, reviewer, and trust boundaries. |

Public dashboard, task, provider, activity, and About reads do not require a wallet, but live records still need a working RPC and contract deployment. The Disputes view is role scoped to the connected wallet. The action buttons on a task appear only when the contract state, role, wallet network, and deadline permit them.

### Follow the three-wallet demo

1. **Provider:** Connect account A, open `/providers/me`, register a profile, export/share its exact document if another browser must read it, and deposit test ETH as bond.
2. **Client:** Connect account B, choose **Post a task**, enter the scope and measurable checklist, set payment, acceptance/work deadlines, review period, required bond, forfeiture cap, and account C as reviewer. Review the summary and fund the task. Follow **View created task**.
3. **Provider:** Switch to account A, open the task, inspect the reviewer and criteria, accept it, then submit a result reference and exact-byte commitment. Accepted-task bond becomes reserved.
4. **Client:** Switch to account B, inspect the result, and either approve it or open a dispute with a committed reason. For the demonstrated disputed path, open the dispute.
5. **Reviewer:** Switch to account C, open the disputed task from its link or `/disputes`, inspect the terms and evidence, enter a provider payment percentage, any forfeiture within the cap, and a rationale, then confirm the decision.
6. **Client and provider:** Each connects their own wallet to withdraw credited test ETH. The provider may also withdraw only bond that is not reserved. The client may leave one rating after settlement; inspect the provider's updated public record.

The final verified local flow used a 0.1 ETH task, 1 ETH provider bond, 0.2 ETH reservation, 60% provider payment, and 0.01 ETH bond forfeiture. It produced 0.06 ETH provider credit, 0.05 ETH client credit (0.04 ETH refund plus 0.01 ETH forfeiture), zero credits after withdrawal, and one 4/5 rating. An unrelated wallet should not see client approval or reviewer decision controls.

## Where the code and evidence live

| Path | Purpose |
| --- | --- |
| `app/` | Next.js route entries and layout. |
| `components/` | Dashboard, task, provider, record, wallet, document, and transaction UI. |
| `lib/` | ABI/deployment configuration, contract reads, permissions, formatting, exact-byte documents, and wallet support. |
| `src/TrustBond.sol` | On-chain task, escrow, bond, settlement, and reputation rules. |
| `script/Deploy.s.sol` | Deployment script for Anvil or Sepolia. |
| `test/TrustBond.t.sol` | Foundry contract and fuzz tests. |
| `tests/frontend/` | Vitest frontend and data/permission tests. |
| `e2e/` | Playwright browser tests and test-only injected Anvil wallet. |
| `.scratch/trustbond-ui-redesign/` | Design plan, before/after captures, checkpoints, and final independent UI evidence. |
| `.scratch/trustbond-build/checkpoints/` | Original implementation evidence and lifecycle screenshots. |
| `README.md` | Full product rules, architecture, and optional Sepolia setup. |

## Check the project

With Node.js 26 active, run these independent gates:

```sh
npm run test:coverage
npm run typecheck
npm run lint
forge build
forge fmt --check src/TrustBond.sol test/TrustBond.t.sol script/Deploy.s.sol
forge test
```

Stop any running `next dev` server before `npm run build`. The browser suite requires both a running frontend and a **fresh disposable** Anvil deployment configured in `.env.local`:

```sh
npm run build
npm run start
```

In another terminal, against that fresh chain:

```sh
E2E_ANVIL=1 npm run test:e2e -- --trace=on
```

The lifecycle test uses fixed disposable accounts and fails if its provider account is already registered. It also fails if `E2E_ANVIL=1` is omitted; the test does **not** silently skip. The suite sends real transactions on the disposable chain and saves settled-task screenshots under `.scratch/trustbond-build/checkpoints/`, so preserve any earlier screenshots you need before rerunning it. Never reset a shared demo chain merely to rerun a test.

### Troubleshooting

| Symptom | Check |
| --- | --- |
| `node:util` has no `styleText`, or Next/Vitest fails at startup | `node --version` must select Node.js 26 for this verified setup. |
| The UI asks for a deployment or cannot load live records | Confirm Anvil is running, inspect the current contract receipt, set the actual address/block in `.env.local`, and restart Next.js. |
| The wallet is connected but actions are unavailable | Check the header network, selected account, task state, role, and deadline. Switch MetaMask to Anvil chain 31337 for the local demo. |
| A committed document says metadata is unavailable | The bytes may exist only in another browser. Export the exact document there and import it here; a hash alone does not host content. |
| Lifecycle E2E says provider account 0 is already registered | Use a new disposable chain and deployment, then update `.env.local`; do not reset a shared chain. |
| A production build or running page behaves oddly while `next dev` is open | Stop `next dev` before `npm run build`, then start only the intended server on port 3000. |

### Optional Sepolia path

The repository supports Sepolia test ETH, but no Sepolia deployment or real MetaMask extension run was verified for this handoff. `README.md` has the complete keystore-based deployment steps. Use an encrypted Foundry keystore with an interactive prompt; never place a signing key in a command or `.env.local`. A Sepolia run needs its own RPC URL, deployed contract address, deployment block, and `NEXT_PUBLIC_CHAIN_ID=11155111`, followed by a frontend restart. Treat this as future work, not part of the passed local test result.

## Issues, challenges, and questions

**No blocking issue remains for the verified local demo.** The final redesign checks caught and fixed a mobile overflow caused by hidden file inputs, long unbroken task-title overflow, invisible keyboard focus on public-profile document import, and a stale homepage test expectation. The final build, browser suite, and independent receipt review passed after those fixes.

Known limits: `local://` document bytes live only in the browser that created or imported them; export/share the exact file for another browser. A matching keccak256 hash proves byte equality, not work quality or permanent availability. Lists and history read bounded subsets and may omit older records. The appointed reviewer can be unavailable or biased; the contract's seven-day dispute timeout can refund the client without a reviewer decision. The final QA did not exercise every timeout/revert view, a real MetaMask extension, or Sepolia. It is not a formal security audit or production-readiness claim.

There is **no open question blocking this local handoff**. Before a public or higher-stakes demonstration, the project owner should decide who holds the reviewer wallet, how exact documents will be hosted/shared across browsers, whether to deploy and test on Sepolia with real MetaMask, and when to obtain a security audit. `README.md` still contains team-name placeholders and a request for presentation screenshots; fill those with real contributors and approved images before presenting.
