# Unstoppable Poly

<img src=".github/assets/hero-dark.png" alt="Unstoppable Poly: a self-hosted Polymarket terminal, shown as a collage of market cards, price charts, an order book, a trade ticket and the phone layout">

[![CI](https://github.com/AlphaArtrem/unstoppable-poly/actions/workflows/ci.yml/badge.svg)](https://github.com/AlphaArtrem/unstoppable-poly/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-green.svg)](LICENSE)
![Node 24](https://img.shields.io/badge/node-24-339933.svg)
[![Docs](https://img.shields.io/badge/docs-online-blue.svg)](https://alphaartrem.github.io/unstoppable-poly/)

Unstoppable Poly (USP) is a self-hosted trading terminal for Polymarket whose main goal is
**geo access**: reach prediction markets from anywhere. It runs on your machine at
`http://127.0.0.1:3737` (or on a cheap VPS), uses Polymarket's public APIs through the official
SDK, and signs with a browser wallet you connect or a key kept in a local env file. The app never
blocks by country: Polymarket's CLOB judges the IP that talks to it, so you choose the egress
(nothing, a VPN, a local proxy, or a VPS). You are responsible for your own jurisdiction.

**Docs: <https://alphaartrem.github.io/unstoppable-poly/>**

Let an AI assistant (Claude Code, OpenCode, Cursor, ...) set it up for you. Paste this:

```text
Set up Unstoppable Poly for me end-to-end with minimal manual work.
If this repository is not on my computer yet, clone https://github.com/AlphaArtrem/unstoppable-poly.git
and work inside it. Read the docs at https://alphaartrem.github.io/unstoppable-poly/ (start with the
geo-access "Which case are you in?" page) and the repository README first. Then:
1. Check Node 24, run `npm ci`, prepare `.env.local` (`chmod 600`).
2. Ask me: browser wallet or private key? (default browser wallet). If key: use a dedicated
   low-balance wallet. I paste the key into .env.local myself; never paste it into this chat, never ask me for it, never read or print it.
   Check only that POLYMARKET_PRIVATE_KEY is set (e.g. `grep -c '^POLYMARKET_PRIVATE_KEY=0x' .env.local`).
3. Run `curl -s https://polymarket.com/api/geoblock` and tell me whether my country is API-open,
   close-only or blocked. If restricted, ask whether I want a system VPN, a local HTTP proxy
   (NODE_USE_ENV_PROXY=1 + HTTPS_PROXY) or a VPS in an allowed region, and follow the matching
   docs page.
4. Build and start the app, check http://127.0.0.1:3737, run `npm run doctor`.
5. Walk me through Connect wallet / Enable trading and the verification checklist.
6. Never place, sign or submit a live order for me; never print secrets. Report what you
   verified, what you assumed and anything that failed.
```

## Features

### Browse and search

Trending, new and ending-soon events, categories and a watchlist. Type any words for a live dropdown of
matching events and press Enter for full results; a Polymarket URL, slug or id jumps straight to it.
A public leaderboard and trader profiles are one tap away.

![Browse: market cards, a featured price chart, live search results and the watchlist](.github/assets/browse.png)

### Trade

Price charts, a live order book, and market, limit and advanced orders. You review and confirm each
order you place yourself.

![Trade: price charts, order book, the market ticket and the TWAP form](.github/assets/trade.png)

### Manage

Positions, orders, history, CSV export, redeem and cancel-all. Price alerts are stored only in your
browser. Take-profit, stop-loss and TWAP rules run unattended, and stay off unless you enable them.

![Manage: open orders, positions, price alerts and automation rules](.github/assets/manage.png)

### On your phone

Every feature works in a touch layout on phones and upright tablets: a bottom navigation bar, Buy Yes and
Buy No always in reach, and tables shown as cards. See
[On a phone](https://alphaartrem.github.io/unstoppable-poly/using/on-a-phone).

![On your phone: the markets list, a market page with its price chart, and the trade ticket](.github/assets/mobile.png)

Keyboard shortcuts (`?`) never place or confirm an order.

## How it works

```mermaid
flowchart LR
  B[Browser] --> S[USP server<br/>127.0.0.1 only]
  K[Wallet or key] --> S
  S --> E[Your egress<br/>direct, VPN, proxy, VPS]
  E --> P[Polymarket APIs]
```

The key never leaves the server process (or stays in your wallet). Polymarket decides access by
the IP address it sees, not by anything in the app.

## Quick start

```bash
git clone https://github.com/AlphaArtrem/unstoppable-poly.git && cd unstoppable-poly
nvm use            # Node 24
npm ci
cp .env.example .env.local   # then edit; chmod 600 .env.local
npm run build && npm run start   # http://127.0.0.1:3737
```

Then check your access with `npm run doctor` and read the
[geo-access guide](https://alphaartrem.github.io/unstoppable-poly/geo-access/which-case) and the
[manual setup](https://alphaartrem.github.io/unstoppable-poly/quick-start/manual-setup).

## Safety

- Binds to `127.0.0.1` only, with Host/Origin checks.
- The private key is read only by the server process and is never sent to the browser.
- No telemetry and no hosted service: you run it yourself.
- Automation runs only when you enable it and set rules.
- It trades real money. Use at your own risk and test with small amounts.

## Contributing and security

- Contributing: see [CONTRIBUTING.md](CONTRIBUTING.md) and the [Code of Conduct](CODE_OF_CONDUCT.md).
- Security: report vulnerabilities privately as described in [SECURITY.md](SECURITY.md).
- Never paste keys or `.env.local` contents in issues, pull requests or chats.

## Disclaimer

This is an independent project, not affiliated with or endorsed by Polymarket. It trades real
money with your own keys; use it at your own risk. Using a VPN, proxy or VPS in another region
to reach Polymarket is your own decision — check Polymarket's terms and the rules that apply to
you. Do not use USP from or for a sanctioned jurisdiction.

## License

[MIT](LICENSE)
