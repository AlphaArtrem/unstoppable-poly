---
sidebar_position: 1
title: Dev setup
---

# Dev setup

Contributions go to the [Unstoppable Poly repository](https://github.com/AlphaArtrem/unstoppable-poly) (MIT).

```bash
nvm install 24 && nvm use
npm ci
cp .env.example .env.local && chmod 600 .env.local
npm run dev            # http://127.0.0.1:3737
```

Ground rules:

- **Real money.** Never place, sign or submit a live order from a script, test or agent. Tests mock
  the SDK. Only you place live orders.
- **The private key stays in the server process.** No secret behind a `NEXT_PUBLIC_` variable.
  Never print env values.
- **Loopback only.** Keep the Host/Origin proxy (`src/proxy.ts`).
- **No app-side jurisdiction gating.** Both sides are always offered; the CLOB decides by IP. Do not
  re-add geoblock or close-only blocking in the app, and add no proxy code (the supported route is
  Node's `NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY`).
- Runtime is Node 24 (`nvm use`).
