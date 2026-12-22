# Agent Instructions

Unstoppable Poly (USP) is a self-hosted Polymarket trading terminal. Docs:
https://alphaartrem.github.io/unstoppable-poly/ (source in `website/docs/`, prompts in `website/prompts/`).

**Main project goal: geo access.** Anyone should be able to reach Polymarket through this
terminal from any location. The app never gates by country (Buy and Sell are always offered);
the CLOB decides by the egress IP. Supported ways to get an allowed egress: local run (works
out of the box where the API is open, including frontend-only IE/JP/NL/KR), system VPN, local
HTTP proxy via Node's `NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY` (shell env, not `.env.local`), or
a cheap VPS in an API-open region (Oracle Always Free, Vultr $3.50, Lightsail $5 eu-west-1).
Guide: `website/docs/geo-access/`.

## If the user only wants to run USP

Follow the docs site: Quick start, then Geo access and Setup. Nothing else is needed: no memory
tool, no Mnema, no git hooks. Do not install development tooling for a user who only runs the app.

## If you are developing USP

1. Read [website/docs/contributing/](website/docs/contributing/) (dev setup, architecture, testing),
   then [hazards](website/docs/contributing/hazards.md) and
   [external facts](website/docs/contributing/external-facts.md) before touching keys, orders or SDK calls.
2. Internal notes for maintainers: [docs/state.md](docs/state.md) (what exists, invariants) and
   [docs/plan.md](docs/plan.md) (phases).
3. **Optional project memory.** This repo ships a Mnema ledger in `.mnema/` (decisions, traps,
   handoffs). If `mnema` is installed, run `mnema boot --task "<task>"` at session start and
   `mnema close-session` before you stop. If it is not installed, skip this step; never install it
   unasked. Mnema is used as-is to support development of this project; contributions go to this
   repository.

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
npm run docs:build         # docs site; broken links fail the build
```

## Where findings go

| Finding | Goes to |
| - | - |
| User-facing behaviour, setup, geo facts | `website/docs/` (and `CHANGELOG.md`) |
| Trap, decision, failed approach for future sessions | `mnema close-session` if you use Mnema, else the PR description |

## Answer shape

Full technical answer first (what changed, commands run, what was verified versus assumed, what
failed and why), then `---`, then a short plain-language **Summary**: what changed, what did not
work, and the one decision now the reader's.

<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->
