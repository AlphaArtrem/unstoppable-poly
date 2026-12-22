---
sidebar_position: 1
title: Key handling
---

# Key handling

- **Prefer wallet mode.** With `POLYMARKET_PRIVATE_KEY` blank, no private key is on disk or on the
  server. You sign each order in your wallet extension. See [Signing](../setup/signing.mdx).
- **Key mode:** use a **dedicated trading wallet** with only the funds you are willing to keep
  there, not your main wallet. Keep `MAX_ORDER_USDC` low.
- `.env.local` is git-ignored; `chmod 600 .env.local`; never commit it, never paste the key into a
  shell history you share, never put it behind `NEXT_PUBLIC_`.
- The key is read only in the server env module (`server-only`); `npm run check` greps the client
  bundle for the key, the relayer key and SDK server code (`scripts/check-bundle.mjs`).
- `npm run doctor` and logs never print the key. AI assistants must never print env values.
- On a VPS: only a dedicated low-balance key, file owned by `usp` (`600`), firewall 22 only, SSH
  key login, no root login. If the server is compromised, the key can be drained, which is why
  browser-wallet mode is preferred on a VPS.
- If the key may have leaked, move funds to a new wallet immediately; a leaked key cannot be revoked.
- The Relayer API key (`POLYMARKET_RELAYER_API_KEY`) is a password too: keep it only in `.env.local`.
