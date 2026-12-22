---
sidebar_position: 1
title: Error codes
---

# Error codes

| Symptom | Cause and fix |
| - | - |
| API answers 401 `WALLET_NOT_CONNECTED` | Wallet mode, no session: click Connect wallet. |
| 409 `KEY_MODE` on connect | A private key is set, so the server signs; blank it to use a browser wallet. |
| 409 `NEEDS_POL` | The signer has under 0.02 POL for an EOA transaction; add POL, or add a relayer key. |
| 403 `AUTOMATION_NEEDS_KEY` | Automation needs `POLYMARKET_PRIVATE_KEY`. |
| 409 `OP_IN_PROGRESS` | A wallet operation is already waiting for your confirmation. |
| Connect: 403 `USER_REJECTED`, 503 `ACCOUNT_LOOKUP_FAILED`, 409 `WALLET_CONFIG`, 500 `CONNECT_FAILED` | You rejected the prompt; Polymarket's profile lookup failed (retry); the account wallet is misconfigured; or sign-in failed. |
| Enable trading: `RELAYER_KEY_REQUIRED` | Add a [Relayer API key](../setup/relayer-api-key.md) and restart, or enable trading on polymarket.com. |
| Enable trading: `Polymarket request failed`, log mentions an RPC `status 400` | `POLYGON_RPC_URL` points at an RPC that rejects large batches; use the default or another provider. |
| Balance 0 after a deposit | Check `https://bridge.polymarket.com/status/<your evm deposit address>`; deposits below the minimum are not processed. |
| Order rejected by the venue (`VENUE_*`) | See [Geo and venue rejections](./geo-venue-rejections.md). |
