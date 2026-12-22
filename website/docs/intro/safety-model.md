---
sidebar_position: 3
title: Safety model
---

# Safety model

- **Real money.** Orders are real. Every order needs your click in the confirmation dialog, and
  the server re-checks tick, minimum size, the `MAX_ORDER_USDC` cap on buys and the size you hold.
- **The private key stays in the server process.** Only the server env module reads it; it is
  never behind a `NEXT_PUBLIC_` variable, and `npm run check` greps the client bundle for it.
  Browser-wallet mode keeps no key on disk at all.
- **Loopback only.** The server binds to `127.0.0.1` and rejects requests whose `Host` or
  `Origin` is not the local one.
- **No telemetry.** The app and this site send no analytics.
- **AI assistants.** The copy-paste prompts always say: never place, sign or submit a live order,
  and never print secrets.

Details: [Security](../security/key-handling.md) and [Hazards](../contributing/hazards.md).
