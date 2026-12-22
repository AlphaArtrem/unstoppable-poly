---
sidebar_position: 1
title: Deposit
---

# Fund the account

Send funds through Polymarket's bridge, not to the wallet address directly. **Portfolio →
Deposit** shows your bridge address for USDC or USDC.e on Polygon with the current minimum, a **QR
code** of exactly that address (black on white so it scans in any theme), and the account it
credits. The app only fetches the address; it never sends funds.

1. Open **Portfolio** and click **Deposit**.
2. Click **Copy address** (or scan the QR code from a phone wallet).
3. In your wallet or exchange, send USDC or USDC.e **on Polygon** to that address. Compare the first
   6 and last 4 characters after pasting, and send a small test amount first.
4. The pUSD balance updates once the bridge credits it, usually within minutes.

![Deposit dialog with the Polygon bridge address, a QR code, the $2 minimum and steps for USDC or USDC.e](/img/screenshots/deposit.png)

Or get all your deposit addresses yourself:

```bash
curl -X POST https://bridge.polymarket.com/deposit \
  -H 'Content-Type: application/json' \
  -d '{"address":"<account wallet>"}'
```

Send a supported token to the matching address (`evm` for Polygon, Arbitrum, Base, Ethereum and
other EVM chains; `svm` for Solana; `btc`; `tron`). USDC on Polygon has a $2 minimum; check
`https://bridge.polymarket.com/supported-assets` for the current list and minimums before sending.
It arrives as pUSD, usually within minutes.
