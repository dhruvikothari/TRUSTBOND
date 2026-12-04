# TrustBond submission

TrustBond is a website for paid work agreements. A client funds a task, a provider locks a refundable bond and submits a result, and a named reviewer can split the payment if the client disputes the result. The contract records the agreement, the money, and the outcome. It does not decide whether the work is good.

The submitted package is the GitHub repository. A separate `.rar` file is not required.

**Repository:** https://github.com/dhruvikothari/TRUSTBOND

**Live website:** https://trustbond-eight.vercel.app

## Team

Fill in every row before turning this in. These values are not stored in the repository.

| Name | CWID | Email |
| --- | --- | --- |
| DHRUVI KOTHARI | 874294333 | dkk@csu.fullerton.edu |
| Het Siddhapura | 826929101 |hetsiddhapura@csu.fullerton.edu |

## Original project

We built TrustBond as an Ethereum application for accountable paid work. A provider registers a service and locks a refundable bond. A client posts a task, sets the payment, deadline, checklist, and reviewer, and funds the payment in escrow. The provider submits a result. The client approves it or opens a dispute, and the named reviewer can split the payment and forfeit part of the bond. The contract keeps the agreement, the money, and the outcome. People decide whether the work is good.

## Nine improvements beyond the minimal submission

The minimal submission is a code package that can be demoed. These nine items are completed in addition to that. Each one maps to one improvement row on the rubric.

| # | Improvement | Where to see it |
| --- | --- | --- |
| 1 | The website is deployed on Vercel and can be opened without installing the project. | https://trustbond-eight.vercel.app |
| 2 | The contract is deployed on Ethereum Sepolia. The live site uses Sepolia test ETH in MetaMask, not a chain running on one laptop. | Contract `0xb6D380B0547915907882ba6E9B047aAAad630883`, chain ID `11155111`, block `12259634` |
| 3 | One contract completes the provider registry, refundable bond, task escrow, dispute decision, pull withdrawals, and one client rating. | `src/TrustBond.sol` |
| 4 | Cancel, expire, work-timeout, review-timeout, and seven-day reviewer-timeout paths release funds instead of leaving them stuck. | State machine below |
| 5 | Task and profile documents stay off-chain. The contract stores a URI and an exact-byte keccak256 commitment, and the site says the file lives in that browser only. | About page and the document notice on each form |
| 6 | The connected wallet, network, role, state, and deadline decide which button appears. A client, provider, reviewer, and visitor do not see one another's actions. | Task page and Disputes |
| 7 | Activity lists contract events and filters by the transaction sender, with links back to the task and provider. | https://trustbond-eight.vercel.app/activity |
| 8 | All ten pages use one editorial layout and remain usable on a phone and on a desktop. | Dashboard, Tasks, Providers, Disputes, Activity, and About |
| 9 | The contract and website are covered by automated tests: 27 Foundry tests, 58 frontend tests, and a browser lifecycle test. | `test/TrustBond.t.sol`, `tests/frontend/`, `e2e/` |

## Features

**Provider.** Register a public profile, deposit and withdraw only unreserved bond, accept an open task, submit a result commitment, withdraw credited payment, and show public reputation counters.

**Client.** Post a task with a checklist, payment, deadlines, required bond, forfeiture cap, and reviewer. Fund the payment into escrow. Approve the result or open one dispute. Withdraw any refund and leave one rating after settlement.

**Reviewer.** See only disputes assigned to the connected wallet. Choose a provider payment percentage and a bond forfeiture up to the cap set at creation. The remainder of the payment returns to the client.

**Visitor.** Read the dashboard, tasks, provider profiles, activity, and About page without connecting a wallet.

**Money rules.** Settlement credits each person. They withdraw their own balance. Forfeited bond goes to the client and cannot exceed the cap. A task settles once.

## Architecture

```mermaid
flowchart LR
    Wallet[MetaMask] --> UI[Next.js TypeScript UI]
    UI --> RPC[Anvil or Sepolia RPC]
    RPC --> Contract[TrustBond contract]
    UI --> Local[Browser-local documents]
    Local --> Hash[Exact-byte keccak256 commitments]
    Hash --> Contract
    Contract --> Ledger[Task escrow, bonds, withdrawal credits]
```

On the public site, the Next.js interface is the Vercel deployment and the RPC is Sepolia. MetaMask signs the transactions. One non-upgradeable `TrustBond` contract holds the provider registry and the task escrow because both use the same bond and payment ledger. OpenZeppelin `ReentrancyGuard` protects the two withdrawal functions. Settlement credits balances. The website reads the contract and its events. The contract remains the authority for every action.

### Contract state machine

| State | Action | Actor and deadline | Result |
| --- | --- | --- | --- |
| None | Create and fund | Client; acceptance deadline before work deadline | Open, payment locked |
| Open | Accept | Eligible provider, through acceptance deadline | Accepted, bond reserved |
| Open | Cancel | Client, through acceptance deadline | Cancelled, client refund credited |
| Open | Expire | Anyone, after acceptance deadline | Expired, client refund credited |
| Accepted | Submit | Assigned provider, through work deadline | Submitted, review starts |
| Accepted | Claim work timeout | Anyone, after work deadline | Settled, client refund and agreed maximum bond forfeiture credited |
| Submitted | Approve | Client, through review deadline | Settled, full payment credited to provider |
| Submitted | Dispute | Client, through review deadline | Disputed, evidence commitment recorded |
| Submitted | Claim review timeout | Anyone, after review deadline | Settled, full payment credited to provider |
| Disputed | Decide | Named reviewer, within seven days | Settled, chosen payment split and capped bond forfeiture credited |
| Disputed | Claim reviewer timeout | Anyone, after seven days | Settled, full client refund and bond release |

### What is stored where

| On-chain, public | Off-chain |
| --- | --- |
| Role addresses, state, payment, bond amounts, deadlines, settlement, and reputation counters | Provider name, description, capabilities, and response estimate |
| URIs and keccak256 commitments | Task title, category, description, checklist, dispute reason, reviewer rationale, and result files |
| Typed events and transaction history | Browser-saved documents or a link the user supplies |

A matching hash shows that the bytes match the commitment. It does not show that the work is correct, true, or safe.

## How to run the deployed website

1. Open https://trustbond-eight.vercel.app.
2. In MetaMask, select **Sepolia**. Turn on **Show test networks** if Sepolia is hidden. Do not add real ETH. Sepolia ETH is free test ETH.
3. Use three Sepolia accounts: provider, client, and reviewer. Request test ETH from https://cloud.google.com/application/web3/faucet/ethereum/sepolia or https://sepolia-faucet.pk910.de/, then send a small amount to the other two accounts.
4. Connect the provider. Open **Providers**, register a profile, and deposit a bond such as `0.05` ETH.
5. Connect the client. Open **Tasks**, then **Post a task**. Enter the work, payment, bond, and the reviewer address, then fund the task.
6. Connect the provider. Open the task, accept it, and submit a result.
7. Connect the client. Approve the result, or open a dispute.
8. If the task is disputed, connect the reviewer, open **Disputes**, and resolve it.
9. Connect the provider and the client to withdraw credited test ETH. The client can leave one rating from 1 to 5.

**Activity** shows the public record of these transactions. The deployed contract is `0xb6D380B0547915907882ba6E9B047aAAad630883`.

## Optional local run

The Vercel site is the version to review. A local run is only for development.

Install Node.js 26, npm, Foundry, and MetaMask. From the repository root:

```sh
npm ci
forge build
forge test
```

To run a local chain instead of Sepolia, start Anvil, deploy `script/Deploy.s.sol`, copy `.env.example` to `.env.local`, set the Anvil contract address and block, then run `npm run dev` and open http://localhost:3000. The full local steps are in `README.md`.
