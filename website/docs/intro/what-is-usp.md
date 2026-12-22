---
slug: /
sidebar_position: 1
title: What is Unstoppable Poly
---

# Unstoppable Poly (USP)

A local trading terminal for Polymarket whose main goal is **geo access**: reach prediction
markets from anywhere, regardless of your location. It runs at `http://127.0.0.1:3737` (or on
a cheap VPS in an allowed region), uses Polymarket's public APIs through the official SDK, and
signs with a browser wallet you connect or with your own key kept in a local env file. There is
no telemetry and no hosted service: you run it yourself.

:::info Geo access in one line
The app never blocks or restricts trading by country: Buy and Sell are always offered.
Polymarket's CLOB judges the IP address that talks to it, so you only need an allowed egress:
nothing if your country is API-open (including frontend-only countries like Ireland, Japan,
Netherlands, South Korea), a VPN or local HTTP proxy if it is close-only or blocked, or a VPS in
an allowed region for 24/7 use. See [Which case are you in?](../geo-access/which-case.mdx).
:::

:::caution Independent project
Not affiliated with or endorsed by Polymarket. It trades real money with your own keys. Read the
[Disclaimer](./disclaimer.md).
:::

Every section of these docs starts with a copy-paste **AI prompt** so an assistant (Claude Code,
OpenCode, Cursor, Antigravity, ...) can do the steps for you. They are all on one page:
[All AI prompts](../ai-prompts.mdx).

**Status:** v1 live-tested with a real wallet, plus Browse, charts and live data,
redeem / cancel-all / alerts, advanced orders and browser-wallet signing.

## What it does

- **Browse** (home page): trending, new and ending-soon events, topic categories, and text
  search, with each event's leading outcomes, 24h volume and end date. No key needed.
- **Search and lookup**: type any words in the header search box (2+ characters) for a live
  dropdown of matching events; press Enter for a full results page. Paste a Polymarket URL, event
  or market slug, or id to jump straight to its markets and live order books.
- **Charts and live data**: price chart per outcome (1H to MAX), order book that updates live,
  and a tape of recent trades; falls back to polling if the live stream drops.
- **Trade**: limit and market orders with server-side safety checks; your open orders on an event
  appear under it with Cancel.
- **Claim, cancel, alert**: Redeem winnings on resolved markets (gasless with a Relayer API key;
  EOA accounts pay POL), cancel all open orders (everywhere or on one event), and price alerts that
  notify you while the app is open (`/alerts`; stored only in your browser).
- **Advanced orders**: limit orders that expire (GTD) or are post-only, and optional take-profit /
  stop-loss and TWAP rules that this app executes for you while it runs (`/automation`).
- **Portfolio** (`/portfolio`): pUSD balance, portfolio value, open and closed positions, open
  orders, trade history and activity, with **Export CSV** on each tab. **Deposit** and
  **Withdraw** are in the account menu (the address button, top right) on every page, and on
  Portfolio.
- **Watchlist**: star an event or outcome (browse cards, market header); the Browse sidebar shows
  starred outcomes with live prices and the change since you starred them. Stored only in your
  browser.
- **Leaderboard and profiles**: public trader rankings and profile pages.
- **Keyboard shortcuts**: press `?` for the list (see [Keyboard shortcuts](../using/keyboard-shortcuts.md)).

New here? Start with [Quick start](../quick-start/one-prompt-setup.mdx).

## Screenshots

Captured from a local run with demo data.

**Browse**

![Browse: trending events with a featured chart](/img/screenshots/home.png)

**Search**

![Search: live dropdown of matching events](/img/screenshots/search.png)

**Event page**

![Event page with price chart, live order book and trade ticket](/img/screenshots/event.png)

**Leaderboard**

![Leaderboard of public traders](/img/screenshots/leaderboard.png)

**Trader profile**

![Public trader profile](/img/screenshots/profile.png)

**Portfolio**

![Portfolio with positions and balances](/img/screenshots/portfolio.png)

**Alerts**

![Price alerts](/img/screenshots/alerts.png)

**Automation**

![Automation page: rules need the server-held key and stay off unless enabled](/img/screenshots/automation.png)

**Shortcuts**

![Keyboard shortcuts overlay](/img/screenshots/shortcuts.png)
