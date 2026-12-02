# TrustBond TDD evidence

This report maps the behavior requested in `extra/TrustBond_Prompt.txt` to executed tests. The full browser suite and independent live-chain and populated-screen review passed. Git is strictly read-only under the project working agreement, so no RED/GREEN commits were made. Exact command output and test names are preserved in `.scratch/trustbond-build/checkpoints/contracts-tdd.md`, `frontend-tdd.md`, and the independent review reports.

## User journeys

1. A provider registers a public profile, deposits bond, accepts eligible work, submits a result commitment, and withdraws only unreserved bond or credited payment.
2. A client funds a scoped task, approves or disputes a submission, receives any refund through pull withdrawal, and rates a settled provider once.
3. The task's named reviewer inspects the agreed record and decides a disputed payment split and capped bond forfeiture.
4. A visitor browses public task/provider records and transaction history without connecting a wallet.
5. Any participant can finalize eligible timeouts without redirecting escrow to themselves.

## Contract RED and GREEN

The Foundry test file was written before `src/TrustBond.sol`. The first meaningful RED command was `forge test --match-contract TrustBondTest -vv`, which exited 1 because the test import of `src/TrustBond.sol` was missing (`Error 6275`). Tool or dependency setup failures were not counted as RED. After implementation and OpenZeppelin installation, the full suite passed with the pinned Solidity 0.8.38 compiler:

```text
.scratch/trustbond-build/checkpoints/forge test --use .scratch/trustbond-build/checkpoints/solc-0.8.38 -vv
27 passed; 0 failed; 0 skipped; fuzz test ran 256 cases
```

The first compiled run had a failing fuzz **test oracle** caused by an inferred narrow arithmetic type. A verbose trace showed the contract settling correctly before the assertion. The oracle was changed to use the stored `uint256` payment, and the production contract was not changed for that test defect. Two later event-log tests passed immediately against unchanged production code; they were added to cover the frontend's history dependency, so no artificial RED was created for those tests.

| Guarantee | Test target | Type | Result |
| --- | --- | --- | --- |
| Provider metadata, bond deposits, reservation, and free withdrawal obey permissions and balances | `testRegistrationAndUpdate`, `testBondDepositAndWithdrawal`, `testAcceptanceReservesOnlyAvailableBond` | Unit/integration | Passed |
| Task creation validates payment, roles, commitments, deadlines, review period, cap, and overflow bounds | `testCreationStoresTermsAndEscrow`, `testCreationValidation`, `testOverflowBoundsAndAdditionalInvalidCommitments` | Unit | Passed |
| Accept, submit, approve, dispute, and reviewer decision enforce role, state, and exact deadline boundaries | `testAcceptanceRoleAndBondRestrictions`, `testSubmissionPermissionsAndDeadline`, `testDisputePermissionsAndTiming`, `testReviewerCanResolveAtExactDeadline` | Unit/integration | Passed |
| Full provider payout, full client refund, and split conserve odd wei and bound forfeiture separately | `testSettlementBoundarySharesAndIndependentForfeiture`, `testFuzzSettlementConservesWei` | Integration/fuzz | Passed |
| Expiry, cancellation, work timeout, review timeout, and dispute timeout release payment and reservation once | `testCancellationAndExpiry`, `testWorkTimeoutForfeitsOnlyAgreedCap`, `testReviewTimeoutAndLateClientActions`, `testDisputeTimeoutReleasesBondWithoutRuling` | Integration | Passed |
| Invalid IDs, lifecycle bypasses, repeated settlement/rating, reverting recipients, and reentrancy attempts fail safely | `testInvalidStatesAndIdsRejectAllLifecycleBypasses`, `testRatingRequiresClientSettledTaskAndOneValidValue`, `testRevertingAndReentrantRecipientsPreserveAccounting` | Adversarial integration | Passed |
| Typed dispute and expiry event sequences carry exact indexed roles and settlement amounts | `testDisputeLifecycleEmitsOrderedTypedEventsWithExactSettlement`, `testExpiryEmitsTerminalStateThenExactRefundSettlement` | Integration | Passed |

The accurate `forge coverage --use .scratch/trustbond-build/checkpoints/solc-0.8.38 --report summary` run passed all 27 tests. `src/TrustBond.sol` reported 100% lines, statements, branches, and functions; the aggregate including test helpers and the deployment script reported 95.00% lines, 95.55% statements, 93.94% branches, and 97.50% functions. `forge build --sizes`, `forge fmt --check`, and the Anvil deployment script dry run passed. An independent reviewer reran all 27 tests, checked the event assertions, and found no confirmed contract defect; see `contract-review.md` in the checkpoint directory.

## Local deployment check

The lead started Anvil chain 31337 and broadcast the tested deployment script using an unlocked disposable Anvil account. The receipt succeeded in block 1 at `0x5FbDB2315678afecb367f032d93F642f64180aa3`. Separate RPC checks returned chain ID 31337, nonempty bytecode, and `taskCount() == 0`. Exact command, transaction hash, and output are recorded in `.scratch/trustbond-build/checkpoints/local-deployment.md`. This is a local test chain, not a Sepolia or production deployment.

## Frontend RED, GREEN, and final gates

The frontend permission, catalog, document, and public-page RED/GREEN cycles are documented in `.scratch/trustbond-build/checkpoints/frontend-tdd.md`. Independent review then found six defects in external metadata handling, explicit-zero filters, snapshot block consistency, wallet account binding, replacement receipts, and timeout countdowns. The author added regression tests and fixed the shared causes; the independent reviewer reproduced the corrected behavior. The browser run later exposed a task-query remount loop, a test-only wallet reset during full navigation, and an ambiguous wallet locator. These were traced to their sources and corrected with focused failing and passing checks; see `frontend-review.md`, `e2e-diagnosis.md`, and `e2e-selector-fix.md` in the checkpoint directory. Final source review then reproduced an Activity Actor address filter defect: sender-only result, dispute, and rating events were omitted. The implementer added two RED regressions, fetched each transaction sender once per event transaction, filtered by that sender, and passed focused and full GREEN checks; see `activity-actor-fix.md`.

A fresh verifier ran these gates with Node.js 26.12.0, all with exit code 0:

```text
npm run test:coverage  58 passed in 11 files
npm run typecheck      passed
npm run lint           passed
npm run build          passed; 11 reported routes
```

Vitest reported 92.5% lines, 91.81% statements, 89.94% branches, and 95.65% functions for the configured `lib/**/*.ts` modules, excluding generated `lib/abi.ts`. The reported modules are catalog, clock, contract, deployments, documents, format, permissions, transaction, and wallet. These numbers do not measure every React component or the entire UI. A separate browser run exercises the critical user journey; see `final-gates.md` for exact command output and limits.

The lead restarted a fresh disposable Anvil chain after the Activity fix, deployed the contract at `0x5FbDB2315678afecb367f032d93F642f64180aa3`, and ran `E2E_ANVIL=1 npm run test:e2e -- --trace=on`. Playwright passed 5/5 tests in 1.4 minutes. The lifecycle test took 58.4 seconds, close to its former 60-second limit. Only that test's timeout was raised to 120 seconds; assertions and application code were unchanged. A second fresh-chain run passed 5/5 tests in 1.1 minutes, with the lifecycle taking 49.3 seconds. The lifecycle exercises provider registration and bond deposit, client funding, provider acceptance and result, client dispute, named-reviewer split decision, exact on-chain credits, withdrawals, and rating. Other browser tests cover rejected signing, wallet change, wrong chain, public desktop/mobile navigation, and wallet persistence across navigation. Typecheck and lint also passed after the timeout edit.

A fresh-context verifier independently inspected the prior retained chain and populated UI. Ten transaction receipts succeeded with the intended actors and ordered lifecycle events. The acceptance block reserved exactly 0.2 ETH; settlement paid 0.06 ETH to the provider, refunded 0.04 ETH to the client, and forfeited 0.01 ETH of bond to the client. Historical credits, actual gas-adjusted withdrawals, final zero credits, freed reservation, task commitments, rating, and reputation counters reconciled. The verifier opened populated task, profile, dashboard, activity, and dispute views at 1440px and 390px; ten responsive checks found no overflow or page errors. Exact blocks, receipts, assertions, and UI limits are in `lifecycle-verification.md`.

Against a post-Activity deployment, another fresh-context verifier checked the Activity Actor address filter in a real browser. The provider filter included Result Submitted and excluded Task Rated even though its event argument mentioned the provider; the client filter included Dispute Opened and Task Rated. All displayed actors matched the filter, an unrelated address returned an empty state, and Clear filters restored all 16 events. Transaction-sender and timestamp RPC checks agreed with the rendered cards; see `activity-actor-verification.md`. The subsequent timeout-only test edit did not change application behavior.

## Known gaps and limits

No Sepolia deployment, real MetaMask extension test, formal contract proof, or production security audit has been performed. Browser-local documents can be unavailable in another browser. A biased or absent named reviewer remains a trust assumption; after seven days without a ruling, the client receives a full payment refund and the provider's bond is released. A fresh reviewer found no demonstrated exploit in Foundry's reentrancy and timestamp warnings, but noted that the existing reentry test does not assert the exact guard revert reason. These are documented limits, not assertions that the app is safe for real funds.
