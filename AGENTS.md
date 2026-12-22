# Agent Instructions

**Main project goal: geo access.** Anyone should be able to reach Polymarket through this
terminal from any location. The app never gates by country (Buy and Sell are always offered);
the CLOB decides by the egress IP. Supported ways to get an allowed egress: local run (works
out of the box where the API is open, including frontend-only IE/JP/NL/KR), system VPN, local
HTTP proxy via Node's `NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY` (shell env, not `.env.local`), or
a cheap VPS in an API-open region (Oracle Always Free, Vultr $3.50, Lightsail $5 eu-west-1).
Guide: `website/docs/geo-access/which-case.mdx`; copy-paste AI prompts sit in `README.md` before each section's manual steps.

## Session start

1. `aw-memory boot --task "<task>"` (or `~/.agents/bin/aw-memory`), then the docs it cites.
2. [docs/state.md](docs/state.md) — what exists, invariants, next action. Geo access:
   [website/docs/geo-access/which-case.mdx](website/docs/geo-access/which-case.mdx); AI prompts: [README.md](../README.md).
3. [docs/plan.md](docs/plan.md) — the phase and slice you are working on.
4. [website/docs/contributing/hazards.md](website/docs/contributing/hazards.md) and [website/docs/contributing/external-facts.md](website/docs/contributing/external-facts.md) before
   touching keys, orders or SDK calls.

## Defining constraints

- **Real money.** Never place, sign or submit a live order from an agent, script or test. Tests
  mock the SDK. Only the user places live orders.
- **The private key stays in the server process.** Only `src/server/env.ts` reads it; it imports
  `server-only`. No secret behind a `NEXT_PUBLIC_` variable. Never print env values.
- **Loopback only.** Bind to `127.0.0.1`; keep the Host/Origin middleware.
- **No app-side jurisdiction gating.** Both sides are always offered; the CLOB decides by IP.
  Do not re-add geoblock/close-only blocking in the app. Egress is the user's choice (VPN, local
  proxy, or VPS in an allowed region); the app never blocks, and `NODE_USE_ENV_PROXY=1` with
  `HTTPS_PROXY` is the supported proxy route (no proxy code inside the app).
- **Keep geo docs current.** When Polymarket's restricted list or cheapest VPS options change,
  update the geo pages under `website/docs/geo-access/` (and `website/docs/contributing/external-facts.md`); README carries no geo steps of its own. Never claim a
  region is allowed without checking `https://polymarket.com/api/geoblock` or `npm run doctor`.
- **Pinned SDK.** `@polymarket/client` stays at an exact version; upgrades are their own change.
- Runtime is Node 24 (`nvm use`).

## Validation

```bash
nvm use && npm run check   # typecheck + lint + vitest + build + client-bundle secret scan
npm run doctor             # read-only account and access status
aw-memory docs drift
```

## Where findings go

| Finding | Goes to |
| - | - |
| Trap, decision, failed approach for future sessions | `aw-memory close-session` |

Record learnings and state in memory, not internal docs (see Project Memory Protocol).

## Answer shape

Full technical answer first (what changed, commands run, what was verified versus assumed, what
failed and why), then `---`, then a short plain-language **Summary**: what changed, what did not
work, and the one decision now the reader's.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
