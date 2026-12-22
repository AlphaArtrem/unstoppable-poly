---
sidebar_position: 5
title: Relayer API key (optional)
---

# Relayer API key (optional)

A relayer key makes approvals and redeem gasless. It is optional:

- **With it**, those operations cost no POL, for every account type. The key's Signer Address
  should match your signer.
- **Without it**, EOA accounts pay POL (see [Account types](./account-types.md)). Safe and
  Deposit Wallet accounts cannot enable trading or redeem from this app; do that on
  polymarket.com (accounts made there usually have their approvals already) or add a key.
- A key-mode **EOA** account uses the POL path even if a relayer key is set.

To create one: sign in at polymarket.com, open **Settings → API Keys → Relayer API Keys**, create a
key, copy the **API Key** and the **Signer Address** into the two variables, and restart. Treat it
like a password: keep it only in `.env.local`. `npm run check` fails if it, or the private key,
ends up in the browser bundle.
