# Security policy

Unstoppable Poly (USP) handles a trading key and places real-money orders. Treat every report
as serious.

## Reporting a vulnerability

Report privately through GitHub Security Advisories:
https://github.com/AlphaArtrem/unstoppable-poly/security/advisories/new

Do not open a public issue for a vulnerability. Never paste a private key, relayer key, API
credential or the contents of `.env.local` into an issue, advisory, pull request or log.

## Scope

- Private key handling (the key stays in the server process; only `src/server/env.ts` reads it).
- Loopback binding and the Host/Origin checks.
- The wallet-mode signing relay and session handling.
- Anything that could leak a secret to the browser bundle or to logs.

Out of scope: Polymarket's own services, and your choice of VPN, proxy or VPS egress.

## Real money

Orders placed through USP are real. Use a dedicated wallet with only the funds you accept
risking, and never run the app on an interface other than `127.0.0.1`.
