---
sidebar_position: 3
title: Account types
---

# Account types

The app trades as one account wallet. How it is found, and how gas works, depend on its type:

| Type | What it is | Approvals and redeem |
| - | - | - |
| EOA | Your signer address itself | Sent as normal transactions: **you pay POL**. Keep about 0.2 POL on the signer; the app refuses to start below 0.02 POL. Up to 17 transactions, one wallet prompt each. |
| Safe | Created for MetaMask-style logins on polymarket.com | Gasless, but only with a relayer key that matches the signer. Otherwise do it on polymarket.com. |
| Deposit Wallet | Accounts created on polymarket.com since 2026-05-04 | Same as Safe. |

In wallet mode the account chip in the header shows the wallet type and the **source**:
`profile` (found through the Polymarket profile of the signer), `chosen` (the "Account wallet"
field) or `default` (no profile, so the address itself is the account). In key mode,
`npm run doctor` prints the same, with `env` meaning your `POLYMARKET_WALLET_ADDRESS` override.
The Deposit dialog always names the account wallet it credits. **An address that has never used
Polymarket trades as a plain EOA account.** That is a new, separate account, not a Polymarket
website account, so check the chip before you deposit. To trade as a different wallet, use the
override (key mode: `POLYMARKET_WALLET_ADDRESS`; wallet mode: the "Account wallet (advanced)"
field in the Connect dialog). The app never deploys a Deposit Wallet for you: if the account
wallet is a smart wallet that is not deployed yet, finish setup on polymarket.com.
