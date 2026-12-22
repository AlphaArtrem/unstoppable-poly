# Contributing

Thanks for helping. Contributions go to this repository (MIT).

## Dev setup

```bash
nvm use            # Node 24
npm ci
npm run check      # typecheck + lint + tests + build + client-bundle secret scan
npm run docs:dev   # docs site
```

## Rules

- **Real money.** Never place, sign or submit a live order from a script, test or agent. Tests
  mock the SDK. Only a person places live orders.
- **The private key stays in the server process.** Only `src/server/env.ts` reads it. No secret
  behind a `NEXT_PUBLIC_` variable. Never print env values.
- **Loopback only.** Bind to `127.0.0.1`; keep the Host/Origin middleware.
- **No app-side jurisdiction gating.** Buy and Sell are always offered; the CLOB decides by IP.
- **Pinned SDK.** `@polymarket/client` stays at an exact version; upgrades are their own change.
- Update docs and `CHANGELOG.md` with behavior changes. Never include secrets in issues or PRs.

More detail: https://alphaartrem.github.io/unstoppable-poly/docs/contributing/dev-setup

## Mnema (optional)

Mnema is an as-is tool used to develop USP. You do not need it; contributions go to this
repository either way.

## Security

See [SECURITY.md](SECURITY.md) for private reporting.
