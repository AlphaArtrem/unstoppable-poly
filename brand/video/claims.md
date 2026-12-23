# Claims ledger: usp-x-promo

Every line shown or spoken in the video, mapped to the doc line that backs it. No figure or feature appears
in the video without a row here.

| Id | On-screen claim | Source |
| - | - | - |
| C1 | Reach prediction markets from anywhere | `website/docs/intro/what-is-usp.md`: "reach prediction markets from anywhere, regardless of your location" |
| C2 | Self-hosted, open source, MIT | `what-is-usp.md` ("you run it yourself"); `website/docs/intro/disclaimer.md` (MIT license) |
| C3 | No hosted service, no tracking; you run it | `what-is-usp.md`: "no telemetry and no hosted service: you run it yourself"; `safety-model.md`: "No telemetry. The app and this site send no analytics." ("tracking" is the plain word for both) |
| C4 | Laptop or a server you pick | `what-is-usp.md`: runs at 127.0.0.1 "or on a cheap VPS in an allowed region" |
| C5 | No geo-blocking in the app: it never blocks by country; Buy and Sell always offered | `what-is-usp.md` info box; `AGENTS.md` "No app-side jurisdiction gating" |
| C6 | Polymarket's order book (the CLOB) decides by IP address; the app does not | `what-is-usp.md`: "Polymarket's CLOB judges the IP address that talks to it" |
| C7 | IE, JP, NL, KR: site blocked, API open, works out of the box | `website/docs/geo-access/which-case.mdx`, frontend-only row (F3) |
| C8 | $0 Oracle Always Free, $3.50 Vultr IPv4, $5 Lightsail Ireland | `website/docs/geo-access/providers-costs.md` (checked 2026-12-22) |
| C9 | Live markets, charts, search | `what-is-usp.md`: Browse, Search and lookup, Charts and live data |
| C10 | Live order book and trade ticket | `what-is-usp.md`: "order book that updates live"; Trade |
| C11 | TP/SL and TWAP run by the app | `what-is-usp.md`: "take-profit / stop-loss and TWAP rules that this app executes for you while it runs" |
| C12 | Portfolio, P&L, CSV export | `what-is-usp.md`: Portfolio with Export CSV |
| C13 | Browser wallet or key read only by the local server | `website/docs/intro/safety-model.md`: key stays in the server process; browser-wallet mode |
| C14 | Bound to 127.0.0.1 (port 3737 with `npm start`) | `safety-model.md`: Loopback only; `package.json` start script |
| C15 | Every order needs your click | `safety-model.md`: "Every order needs your click in the confirmation dialog" |
| C17 | Everything you need to trade: markets, search, charts, live book, limit and market orders, portfolio, deposit and withdraw | `what-is-usp.md` "What it does" list; `website/docs/funds/` |
| C18 | Pro tools: TWAP, TP/SL, price alerts, CSV export | `what-is-usp.md`: Advanced orders, alerts, Export CSV |
| C19 | Coming soon: AI market analysis, live news and data aggregator | `website/docs/contributing/roadmap.md` "Planned" (PR 16) |
| C16 | Not affiliated; VPN/VPS is your call; not for sanctioned jurisdictions | `disclaimer.md` |

Screens are the demo-data captures in `website/static/img/screenshots/` (no real account data).
