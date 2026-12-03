# TrustBond progress

Updated 2026-12-02. The public site is the Vercel deployment on Sepolia. Sepolia ETH is test ETH and has no dollar value.

## Where it stands

| Area | Status |
| --- | --- |
| TrustBond contract on Sepolia | Deployed |
| Public website on Vercel | Deployed and redeployed with the Sepolia settings |
| Provider, client, and reviewer flow in the website | Ready to use with Sepolia test ETH |
| Local Anvil demo as the public site | Replaced by the Vercel site |
| Real ETH, mainnet, or a production launch | Not part of this project |

## Public deployment

| Item | Value |
| --- | --- |
| Site | `https://trustbond-eight.vercel.app` |
| Network | Sepolia, chain ID `11155111` |
| Contract | `0xb6D380B0547915907882ba6E9B047aAAad630883` |
| Deployment block | `12259634` |
| RPC | `https://ethereum-sepolia-rpc.publicnode.com` |
| Deployer account | `0x2c3ce78192d561d3d2f395688a4498713449842b` |

Vercel production variables are `NEXT_PUBLIC_CHAIN_ID`, `NEXT_PUBLIC_SEPOLIA_CONTRACT_ADDRESS`, `NEXT_PUBLIC_SEPOLIA_DEPLOYMENT_BLOCK`, and `NEXT_PUBLIC_SEPOLIA_RPC_URL`. The site was redeployed after those values were saved.

## What is already built

- One contract records the provider registry, refundable bond, task escrow, dispute decision, withdrawals, and one rating.
- The website has Dashboard, Tasks, Post a task, task workspace, Providers, provider workspace, public provider profile, Disputes, Activity, and About.
- A client funds a task, a provider accepts it and submits a result, and the named reviewer can split a dispute.
- Documents stay in the browser that created them. The contract stores the commitment, not the file.
- The interface no longer describes the public site as a local demo or a semester project. The banner reads as the selected test network.

## How to use the public site

Use three MetaMask accounts on Sepolia. The Deployer account is the provider. Create separate Client and Reviewer accounts and send them a small amount of Sepolia ETH from the Deployer. Do not use the published Anvil test keys on Sepolia.

1. Connect the Deployer account, register a provider profile, and deposit a small bond.
2. Connect the Client account, post a task, set the Reviewer address, and fund the payment.
3. Connect the Deployer account, accept the task, and submit a result.
4. Connect the Client account and open a dispute, or approve the result.
5. Connect the Reviewer account and resolve the dispute.
6. Each party withdraws credited test ETH. The client can leave one rating.

## Still not done

- The three-account walkthrough on the live site has not been completed end to end after the redeploy.
- The copy changes from this update are in the project files and are not on the live Vercel site until they are pushed and Vercel redeploys.
- No security audit and no mainnet deployment.
