---
sidebar_position: 4
title: .env.local reference
---

# Fill in `.env.local`

| Variable | Required | What it is |
| - | - | - |
| `POLYMARKET_PRIVATE_KEY` | key mode only | Signer key. Leave blank for wallet mode. Export it from your wallet, or from your Polymarket account settings for an email or Google login. |
| `POLYMARKET_WALLET_ADDRESS` | no | Override of the account wallet (key mode only). Normally found automatically. |
| `POLYMARKET_RELAYER_API_KEY` | no | Makes approvals and redeem gasless. See [Relayer API key](./relayer-api-key.md). |
| `POLYMARKET_RELAYER_API_KEY_ADDRESS` | with the relayer key | The **Signer Address** shown next to that key. Set both or neither. |
| `POLYGON_RPC_URL` | no | Polygon JSON-RPC for wallet operations. Default `https://polygon-bor-rpc.publicnode.com`. It must accept batches of more than 10 requests; the SDK's built-in default does not. |
| `MAX_ORDER_USDC` | no | Server-side cap per buy, in pUSD. Default 25. |
| `AUTOMATION_ENABLED` | no | `true` turns on take-profit/stop-loss and TWAP rules, which place orders **without asking again**. Key mode only. Default off. |
| `AUTOMATION_FILE` | no | Where rules are saved. Default `.data/automation.json` (gitignored). |
| `PORT` | no | Default 3737. The server only listens on 127.0.0.1. |

Proxy variables (`HTTPS_PROXY`, `NODE_USE_ENV_PROXY`, ...) belong in the **shell**, not in
`.env.local`: see [Local HTTP proxy](../geo-access/local-proxy.mdx).
