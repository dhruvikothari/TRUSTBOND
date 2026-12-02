# TrustBond progress

Compiled 2026-11-20 from the saved build and redesign checkpoints. This file did not rerun tests. The last recorded verification is 2026-11-18. It describes the local testnet demo. It is not a Sepolia, MetaMask, audit, or production claim.

Source of the work: `extra/TrustBond_Prompt.txt`.

## Where it stands

| Area | Status |
| --- | --- |
| One TrustBond contract: registry, bond, escrow, settlement, reputation | Done and locally verified |
| Local Anvil deployment and three-wallet lifecycle | Done and locally verified |
| Ten-route Next.js app for visitor, provider, client, and reviewer | Done and locally verified |
| Editorial UI redesign of every existing route | Done and locally verified |
| Frontend, contract, typecheck, lint, production build, and browser tests | Passed in the last recorded run |
| Sepolia deployment and a real MetaMask extension demo | Not done |
| Formal security audit, mainnet, or production launch | Not done |
| Git commit of the source | Not done. Work is still unstaged and uncommitted |

Latest recorded results: **58/58** frontend tests, **27/27** Foundry tests (256 fuzz runs), **8/8** Playwright tests, typecheck, lint, contract format, contract build, and production build all passed. An independent check decoded ten successful lifecycle receipts and the exact ETH movements.

## What the application does

A client funds a task. A provider deposits a refundable bond, accepts the task, and submits a result commitment. The client approves or disputes. The reviewer named at creation may settle a dispute with a payment split and a bond forfeiture up to a cap set at creation. People judge whether the work is good. The contract records money, roles, commitments, state, and outcome.

Agreed product rules that are implemented:

- One non-upgradeable contract. No owner, token, fee, or upgrade path. OpenZeppelin `ReentrancyGuard` guards the two withdrawals.
- The first registered provider with enough available bond may accept an open task. The client does not pick the provider afterward.
- The client names one reviewer at creation. That reviewer is trusted and receives no fee. A missing ruling for seven days refunds the client's payment and releases the provider's bond.
- States: Open, Accepted, Submitted, Disputed, Settled, Expired, Cancelled.
- Actions at a deadline are allowed at the exact time. Timeout claims are allowed only after that time.
- Settlement pays by withdrawal credits. Users pull ETH out themselves.
- Long documents stay off chain. The demo stores `local://` bytes in the browser and commits an exact-byte keccak256 hash. A matching hash shows the bytes match. It does not host the file or judge quality.
- Lists and activity read a bounded recent window and say so when older records may be missing.
- Test ETH only. No mainnet and no ERC-8004.

## App build

Evidence lives in `.scratch/trustbond-build/checkpoints/`. The summary there is `STATUS.md`. Behavior mapped to tests is `TDD_EVIDENCE.md`.

| Step | What was finished | Record |
| --- | --- | --- |
| Toolchain | Foundry 1.9.0, Solidity 0.8.38, Node.js 26.12.0, OpenZeppelin 5.4.0, npm packages, Playwright Chromium | `toolchain-audit.md` |
| Contract design | Combined registry, bond, escrow, and credits; state table and settlement rules | `contract-design.md` |
| Contract tests, then contract | Tests written first. First real failure was the missing contract. Then 27/27 passed. Contract coverage 100% lines, statements, branches, and functions | `contracts-tdd.md`, `contract-review.md` |
| Frontend design | Routes, wallet states, visual system, and the checks each page needed | `frontend-design.md` |
| Frontend | Dashboard, tasks, creation, task workspace, providers, disputes, activity, about, documents, and transactions. 58 tests in 11 files. Library-module coverage about 92.5% lines | `frontend-tdd.md`, `frontend-review.md` |
| Local deploy | Anvil chain 31337. Deterministic demo address `0x5FbDB2315678afecb367f032d93F642f64180aa3` | `local-deployment.md` |
| Browser lifecycle | Provider, client, and reviewer on a fresh chain: register, fund, accept, submit, dispute, split, withdraw, rate | `lifecycle-verification.md` |
| Activity actor fix | The actor filter now uses the transaction sender, so sender-only result, dispute, and rating events are included | `activity-actor-fix.md`, `activity-actor-verification.md` |
| Requirements check | No missing mandatory behavior found against the original brief | `requirements-audit.md` |
| Final source review | No new material defect. README, `.env.example`, and `TDD_EVIDENCE.md` written | `final-source-review.md`, `final-gates.md` |

The original browser suite was 5/5. The redesign later added UI checks and the last recorded suite is 8/8.

The verified local money path used a 0.1 ETH task, a 1 ETH provider bond, and a 0.2 ETH reservation. The reviewer paid the provider 60% and forfeited 0.01 ETH. That produced 0.06 ETH for the provider and 0.05 ETH for the client (0.04 ETH refund plus 0.01 ETH forfeiture). Both withdrew to zero credits. The client left one 4/5 rating. Contract balance and remaining provider bond were 0.99 ETH.

## Routes in the app

| Page | Route |
| --- | --- |
| Dashboard | `/` |
| Task agreements | `/tasks` |
| Post a task | `/tasks/new` |
| Task workspace | `/tasks/<id>` |
| Provider directory | `/providers` |
| My provider workspace | `/providers/me` |
| Public provider record | `/providers/<address>` |
| Disputes | `/disputes` |
| Activity | `/activity` |
| About | `/about` |

Public reads do not need a wallet. Disputes are limited to the connected wallet. Task actions appear only when the contract state, role, network, and deadline allow them.

## UI redesign

Done after the app build. Contract, permission, money, and transaction behavior were left in place. Evidence is `.scratch/trustbond-ui-redesign/`. The plan is `plan.md`. The running status is `checkpoints/STATUS.md`. The design spec is `spec.md`.

| Phase | What was finished | Status |
| --- | --- | --- |
| 0. Baseline | Assumptions and screenshots of all ten routes at 375px and 1440px | Verified |
| 1. Foundation | Shared color, type, spacing, header, mobile menu, footer, cards, About, transaction banner and dialog styling. No icon package | Verified |
| 2. Dashboard and discovery | Role choice, metrics, agreement flow, search, filters, result counts, bounded-data notice | Verified |
| 3. Agreement and provider workspace | Three-step task form and provider directory / bond workspace | Verified |
| 4. Task lifecycle and records | Next action, terms, documents, evidence, settlement, timeline, disputes, and activity | Verified |
| 5. Independent verification | All ten routes, keyboard, zoom, contrast, overflow, documents, and a fresh-chain lifecycle | Verified for the local scope |

Fixes made during that verification:

- Hidden file inputs no longer force horizontal overflow at 390px.
- Long unbroken task titles wrap.
- Keyboard focus is visible on the public-profile document import control.
- A timeout-settlement badge that described the wrong outcome was corrected.
- Full transaction hashes stay readable on touch screens.
- Two public tests were updated from the old homepage title to the current heading.

## What is not done

- No Sepolia deployment was run, and no real MetaMask extension was tested. The passing browser wallet is a test-only injected wallet.
- No formal security audit and no mainnet use.
- Not every timeout, revert, missing-deployment, and pending state was forced in the browser. Pending and reverted receipts have frontend unit coverage.
- Native browser menu zoom was not the method used for the 200% text check.
- At 188 CSS pixels the header clips. The passing reflow target that was checked is 320 CSS pixels.
- `README.md` still has `[Name]` team placeholders and a note that presentation screenshots are still to be added.
- Visual preference is for a person to judge from the saved screenshots.
- Source remains uncommitted because the working agreement kept Git read-only.

## Handoff files already written

| File | What it is |
| --- | --- |
| `run.md` | How to start Anvil, deploy, configure, and walk the three-wallet demo |
| `TrustBond_Final_Project_Report.docx` | Written project report |
| `README.md` | Product rules, architecture, and the optional Sepolia steps |
| `TDD_EVIDENCE.md` | Original brief mapped to the tests that passed |
| `.scratch/trustbond-build/checkpoints/STATUS.md` | App-build checkpoint |
| `.scratch/trustbond-ui-redesign/checkpoints/STATUS.md` | Redesign checkpoint |
| `.scratch/trustbond-report/checkpoints/facts.md` | Source-backed facts used for the report |

## How to recheck

Use Node.js 26. From the repo root, with Foundry on `PATH`:

```sh
npm run test:coverage
npm run typecheck
npm run lint
forge build
forge fmt --check src/TrustBond.sol test/TrustBond.t.sol script/Deploy.s.sol
forge test
```

The browser suite needs a fresh disposable Anvil chain, `.env.local` pointed at that deployment, and the production server. Stop `next dev` before `npm run build`. Then:

```sh
E2E_ANVIL=1 npm run test:e2e -- --trace=on
```

Setup, page-by-page navigation, and the demo script are in `run.md`.
