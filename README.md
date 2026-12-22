# Local Polymarket Terminal

A local trading terminal for Polymarket whose main goal is **geo access**: reach prediction
markets from anywhere, regardless of your location. It runs at `http://127.0.0.1:3737` (or on
a cheap VPS in an allowed region), uses Polymarket's public APIs through the official SDK, and
signs with a browser wallet you connect or with your own key kept in a local env file.

> **Geo access in one line:** the app never blocks or restricts trading by country — Buy and
> Sell are always offered. Polymarket's CLOB judges the IP address that talks to it, so you
> only need an allowed egress: nothing if your country is API-open (including frontend-only
> countries like Ireland, Japan, Netherlands, South Korea), a VPN or local HTTP proxy if it is
> close-only/blocked, or a VPS in an allowed region for 24/7 use. Full guide with costs and
> security tradeoffs: **[website/docs/geo-access/which-case.mdx](website/docs/geo-access/which-case.mdx)**. Every section below starts
> with a copy-paste **AI prompt** so an assistant (Claude Code, OpenCode, Cursor, Antigravity, …)
> can do the steps for you.

> **Status:** v1 live-tested with a real wallet, plus Browse (Phase 5), charts/live data (Phase 6), redeem/cancel-all/alerts (Phase 7), advanced orders (Phase 8) and browser-wallet signing (Phase 10). See [docs/state.md](docs/state.md).

## What it does

- **Browse** (home page): trending, new and ending-soon events, eight categories, and keyword
  search, with each event's leading outcomes, 24h volume and end date. No key needed.
- **Lookup**: paste a Polymarket event URL, slug, or id to jump straight to its markets and live
  order books.
- **Charts and live data**: price chart per outcome (1H to MAX), order book that updates live,
  and a tape of recent trades; falls back to polling if the live stream drops.
- **Trade**: limit and market orders with server-side safety checks; your open orders on an event
  appear under it with Cancel.
- **Claim, cancel, alert**: Redeem winnings on resolved markets (gasless with a Relayer API key; EOA accounts pay POL),
  cancel all open orders (everywhere or on one event), and price alerts that notify you while the
  app is open (`/alerts`; stored only in your browser).
- **Advanced orders**: limit orders that expire (GTD) or are post-only, and optional take-profit /
  stop-loss and TWAP rules that this app executes for you while it runs (`/automation`).
- **Portfolio** (`/portfolio`): pUSD balance, portfolio value, open and closed positions, open
  orders, trade history and activity, with **Export CSV** on each tab. **Deposit** and **Withdraw** are in the
  account menu (the address button, top right) on every page, and on Portfolio.
- **Watchlist**: star an event or outcome (browse cards, market header); the Browse sidebar shows
  starred outcomes with live prices and the change since you starred them. Stored only in your
  browser.
- **Keyboard shortcuts**: press `?` for the list (see [Keyboard shortcuts](#keyboard-shortcuts)).

## Before you trade: which geo case are you in?

**AI prompt (copy-paste) — check my location and tell me which path to take:**

```text
Check whether this machine can trade on Polymarket's API right now.
1. Run `curl -s https://polymarket.com/api/geoblock` and report country, region, blocked.
2. Compare with Polymarket's restricted list (website/docs/contributing/external-facts.md F1-F3 and
   https://docs.polymarket.com/developers/CLOB/geoblock).
3. Tell me which case I am in: API-open (works out of the box; frontend-only countries like
   IE/JP/NL/KR are API-open), close-only on the API (Sell works, Buy needs an allowed egress),
   or blocked (needs an allowed egress).
4. If I need an allowed egress, recommend the cheapest option for me between: a system VPN, a
   local HTTP proxy with Node's env proxy (`NODE_USE_ENV_PROXY=1`, `HTTPS_PROXY=http://127.0.0.1:<port>`),
   or a VPS in an allowed region (Oracle Always Free ARM, Vultr $3.50 IPv4, AWS Lightsail $5 in
   eu-west-1). Ask me which I prefer. Do not change app code or re-add jurisdiction gating.
```

Manual check — Polymarket restricts **API** trading in many countries, not only the website.
Check what Polymarket sees from your connection:

```bash
curl -s https://polymarket.com/api/geoblock    # { blocked, ip, country, region }
npm run doctor                                  # read-only: geoblock country + close-only mode
```

Then pick the path that matches (details and costs in [website/docs/geo-access/which-case.mdx](website/docs/geo-access/which-case.mdx)):

| Case | Countries (examples) | What you need |
| - | - | - |
| **Works out of the box** | API-open countries, and frontend-only restricted ones: Ireland, Japan, Netherlands, South Korea (Malta for sports) | Nothing. Run locally; the app calls the API, and the API is open. |
| **Close-only on the API** | US, GB, AR, AU, BR, CA (some provinces), DE, FR, IT, PL, SG, NZ, TH, TW, … | An allowed egress IP to **buy** (Sell/close still works from a close-only IP). Use a **system VPN**, a **local HTTP proxy** with Node's env proxy, or a **VPS in an allowed region**. |
| **Blocked completely (OFAC)** | IR, SY, CU, KP, Crimea/Donetsk/Luhansk | Same as above: VPN, proxy, or an allowed-region VPS. |

This terminal does not block or restrict orders by detected location: Buy and Sell are always
available, and Polymarket's CLOB remains the final authority. If your connection is restricted,
the venue may reject the order (`VENUE_*`); the app itself does not gate it. Using a VPN, proxy
or VPS to reach Polymarket is your own decision — check Polymarket's terms and your local rules.

### Three ways to get an allowed egress

#### 1. System VPN on your computer

**AI prompt (copy-paste):**

```text
Help me run the Local Polymarket Terminal through a system VPN. Ask which VPN/exit I use.
1. Confirm the VPN exit is in an API-open country: `curl -s https://polymarket.com/api/geoblock`
   (expect an allowed country; frontend-only IE/JP/NL/KR are fine because the API is open).
2. Start the app with `npm run start` (or `npm run build && npm run start`) and verify
   http://127.0.0.1:3737. Remind me to keep the VPN connected while the app and automation run.
3. Do not place, sign or submit any order; never print secrets.
```

Manual — connect a VPN (WireGuard, commercial VPN, Tailscale exit node) with an exit in an
API-open country, confirm with `curl -s https://polymarket.com/api/geoblock`, then `npm run
start`. Keep it on while the app (and automation) runs. If you use split tunnelling, route
`polymarket.com`, `clob.polymarket.com`, `gamma-api.polymarket.com`,
`data-api.polymarket.com`, `bridge.polymarket.com` through the tunnel.

#### 2. Local HTTP proxy, no system-wide VPN

**AI prompt (copy-paste):**

```text
Configure this repository to run through my local HTTP proxy without a system-wide VPN.
Ask me for the proxy URL (default http://127.0.0.1:7890) and verify it works.
1. Export in the shell (NOT .env.local): HTTPS_PROXY=<proxy>, HTTP_PROXY=<proxy>,
   NO_PROXY=127.0.0.1,localhost, NODE_USE_ENV_PROXY=1.
2. Confirm Node is 24+ and `npm run doctor` reports an API-open geoblock country.
3. Start the app (`npm run start`) in that same shell and verify http://127.0.0.1:3737.
4. If the proxy is SOCKS-only, tell me to use a system VPN or a local HTTP proxy in front of it.
   Do not place any order.
```

Manual — Node 24+ has a built-in env proxy (verified on Node 24.22.3 and 26.15.0):

```bash
export HTTPS_PROXY=http://127.0.0.1:7890 HTTP_PROXY=http://127.0.0.1:7890
export NO_PROXY=127.0.0.1,localhost NODE_USE_ENV_PROXY=1
npm run doctor && npm run start
```

Set these in the **shell**, not in `.env.local` (Next.js loads `.env.local` after Node reads
the proxy settings). Node's env proxy needs an HTTP(S) proxy, not a bare SOCKS one.

#### 3. VPS in an allowed region

**AI prompt (copy-paste) — the assistant deploys it for you:**

```text
Deploy the Local Polymarket Terminal on a fresh Ubuntu 24.04 VPS for me.
Provider/plan: <Oracle Cloud Always Free ARM | Vultr Cloud Compute $3.50 IPv4 | AWS Lightsail $5 | other>.
Region: choose one whose country is API-open for Polymarket (prefer Ireland eu-west-1 / Stockholm /
Amsterdam / Helsinki; avoid US, UK, Germany, France, Italy, Singapore, Australia, Canada, Brazil).
Host: <user@ip or ssh alias>. I will approve SSH/sudo steps.

1. Firewall/security group: inbound ONLY TCP 22 (from my IP if possible). Never open 3737.
2. On the host: create user `pmterm`, install nvm + Node 24, clone
   https://github.com/AlphaArtrem/local-polymarket-terminal.git to /home/pmterm/app, `npm ci`,
   `npm run build`, `cp .env.example .env.local && chmod 600 .env.local`.
   If RAM is 512 MB, add 1-2 GB swap before building.
3. Signing mode: <wallet mode — recommended, leave POLYMARKET_PRIVATE_KEY blank | key mode — I will
   paste a dedicated low-balance key>. Set MAX_ORDER_USDC=25.
4. Install /etc/systemd/system/pmterm.service exactly as in README "Run on a VPS" (User=pmterm,
   WorkingDirectory=/home/pmterm/app, PORT=3737, ExecStart=/bin/bash -lc 'source ~/.nvm/nvm.sh &&
   nvm use 24 >/dev/null && exec npm run start', Restart=on-failure, NoNewPrivileges, PrivateTmp),
   enable and start it.
5. Verify on the host: `npm run doctor` (read-only) shows an API-open country and close-only false
   (or tells me the region is wrong). Check `systemctl status pmterm`.
6. Give me the tunnel command: `ssh -N -L 3737:127.0.0.1:3737 pmterm@<host>` and say to open
   http://127.0.0.1:3737. Remind me: in wallet mode the extension signs on my computer; the VPS
   sends orders. Never expose 3737, never place/sign an order, never print secrets.
```

Manual — cheapest options (prices checked 2026-12-22; verify at the provider): **Oracle Cloud
Always Free** Ampere A1 ARM (≈ **$0**, capacity is often scarce), **Vultr** Cloud Compute
512 MB **$3.50/mo with IPv4** ($2.50 is IPv6-only), **AWS Lightsail** 512 MB **$5/mo** with
IPv4 (Ireland `eu-west-1`), **Hetzner** CAX11/CX22 ≈ €3.3–3.8/mo (Helsinki), **DigitalOcean**
≈ $4/mo (Amsterdam). Pick an API-open region: Ireland, Finland, Sweden, Switzerland, Spain,
Netherlands (frontend-only but API-open), etc. Avoid US, UK, Germany, France, Italy, Singapore,
Australia, Canada, Brazil. Confirm with `npm run doctor` on the VPS. Step-by-step:
[Run on a VPS](#run-on-a-vps-cheapest-options-allowed-region) below and
[website/docs/geo-access/vps.mdx](website/docs/geo-access/vps.mdx).

## Setup

You need a Polymarket account, or a wallet you are happy to trade from as a plain account. The
terminal trades as that account; it does not create one. Fuller documentation will come later;
this README covers what you need to run it.

### Run locally

**AI prompt (copy-paste) — local install, browser-wallet mode (recommended):**

```text
Set up the Local Polymarket Terminal in this repository on my computer.
Goal: a working local instance at http://127.0.0.1:3737 in BROWSER WALLET mode (no key on disk).
1. Check `node -v`; if not 24.x, `nvm install 24 && nvm use 24` (see .nvmrc).
2. `npm ci`; `cp .env.example .env.local` if missing; `chmod 600 .env.local`. Leave
   POLYMARKET_PRIVATE_KEY blank; keep MAX_ORDER_USDC=25.
3. `npm run build` then `npm run start` (background); verify http://127.0.0.1:3737 responds.
4. `curl -s https://polymarket.com/api/geoblock` and tell me the country and whether it is API-open
   (website/docs/contributing/external-facts.md F1-F3). Do NOT add app-side jurisdiction gating.
5. Tell me the URL and the UI steps: Connect wallet, pick my EIP-6963 extension on Polygon, sign
   "Sign in to Polymarket", Enable trading if shown.
6. Never place, sign or submit an order; never print .env.local values. Report passed/failed.
```

Manual:

```bash
nvm install 24 && nvm use      # Node 24 is required by the SDK
npm ci
cp .env.example .env.local     # .env.local is git-ignored; never commit it
chmod 600 .env.local
npm run build && npm run start # http://127.0.0.1:3737
```

`npm run dev` also works for development. Then pick how you sign (next section).

### Two ways to sign

**AI prompt (copy-paste) — key mode (for automation):**

```text
Set up the Local Polymarket Terminal in this repository on my computer in KEY MODE
(server-side key) so automation works.
1. Check Node 24 (`node -v`, nvm if needed), run `npm ci`; if .env.local is missing,
   `cp .env.example .env.local && chmod 600 .env.local`.
2. Ask me to paste a DEDICATED low-balance wallet's private key (0x + 64 hex) and write it to
   POLYMARKET_PRIVATE_KEY in .env.local. Never echo it, never commit it, never use NEXT_PUBLIC_.
   Leave POLYMARKET_WALLET_ADDRESS blank unless I give an override; keep MAX_ORDER_USDC=25;
   leave AUTOMATION_ENABLED=false until I ask.
3. Run `npm run doctor` (read-only) and show: mode, wallet type, wallet source, gasless, pUSD
   balance, geoblock country, close-only mode (redact addresses if you like).
4. `npm run build` and `npm run start` (background); verify http://127.0.0.1:3737 responds.
5. Tell me to check the header and Enable trading if the wallet is not approved yet.
6. Never place, sign or submit an order; never print the private key or relayer key.
```

Manual — the app is in **key mode** when `POLYMARKET_PRIVATE_KEY` is set and in **wallet mode** when it is
blank. The two are exclusive: in key mode the Connect button is hidden and `POST /api/wallet/session`
answers 409 `KEY_MODE`. Full security notes and tradeoffs: [website/docs/setup/signing.mdx](website/docs/setup/signing.mdx).

**A. Connect a browser wallet (default, recommended; no key on disk).** Leave `POLYMARKET_PRIVATE_KEY` blank,
open the app and click **Connect wallet**. Wallets that announce themselves through EIP-6963 are
listed (MetaMask, Phantom, Rabby, Trust, Coinbase and similar extensions; mobile wallets and
WalletConnect are not supported). Use Polygon.

- You sign **Sign in to Polymarket** once per session. It proves you own the address and gives
  the server Polymarket API credentials, which stay in server memory, tied to an HttpOnly cookie.
  It is not a transaction and costs nothing.
- Later prompts are real: each **order** is a typed-data signature, and each approval or redeem on
  an EOA account is a transaction that costs POL. Read the prompt; the app shows what it asked for.
- The server keeps one session (idle 12 h, at most 24 h). A restart ends it; reconnect. If you
  close the tab mid-order, the server may still post it: check Open orders before retrying.
- Rejecting a prompt shows "Request rejected in the wallet." and changes nothing.
- **Pros:** no key on disk or on the server (best on a VPS); you approve every order; a compromised
  server only exposes the session. **Cons:** a prompt per action; the extension must be on the
  machine you browse from; **automation (TP/SL, TWAP) does not work**; a restart or 24 h ends the
  session; mobile/WalletConnect not supported.

**B. Server key.** Set `POLYMARKET_PRIVATE_KEY` (`0x` + 64 hex) in `.env.local`. The server signs
everything and the key never reaches the browser. The account wallet is found automatically from
the key; `POLYMARKET_WALLET_ADDRESS` is only an optional override. **Automation (take-profit,
stop-loss, TWAP) needs this mode**, because it runs while no browser is connected.

- **Safety:** use a **dedicated trading wallet** with a low balance (not your main wallet), keep
  `MAX_ORDER_USDC` low, keep `.env.local` `chmod 600` and git-ignored, never use `NEXT_PUBLIC_`,
  never print or commit the key. `npm run check` greps the client bundle for the key and relayer
  key. On a VPS, prefer wallet mode; if you use a key there, the server can place orders without
  a prompt (especially with `AUTOMATION_ENABLED=true`) and a compromised server can drain that
  wallet. A leaked key cannot be revoked — move funds.
- **Pros:** unattended automation; works headless; no wallet prompt per order; survives restart.
  **Cons:** the secret lives on the machine; the server can trade without asking; compromise means
  loss of that wallet's funds; restart needed after changing the key.

### Account types

The app trades as one account wallet. How it is found, and how gas works, depend on its type:

| Type | What it is | Approvals and redeem |
| - | - | - |
| EOA | Your signer address itself | Sent as normal transactions: **you pay POL**. Keep about 0.2 POL on the signer; the app refuses to start below 0.02 POL. Up to 17 transactions, one wallet prompt each. |
| Safe | Created for MetaMask-style logins on polymarket.com | Gasless, but only with a relayer key that matches the signer. Otherwise do it on polymarket.com. |
| Deposit Wallet | Accounts created on polymarket.com since 2026-05-04 | Same as Safe. |

In wallet mode the account chip in the header shows the wallet type and the **source**:
`profile` (found through the Polymarket profile of the signer), `chosen` (the "Account wallet"
field) or `default` (no profile, so the address itself is the account). In key mode,
`npm run doctor` prints the same, with `env` meaning your `POLYMARKET_WALLET_ADDRESS` override.
The Deposit dialog always names the account wallet it credits. **An address that has never used Polymarket
trades as a plain EOA account.** That is a new, separate account, not a Polymarket website
account, so check the chip before you deposit. To trade as a different wallet, use the override
(key mode: `POLYMARKET_WALLET_ADDRESS`; wallet mode: the "Account wallet (advanced)" field in the
Connect dialog). The app never deploys a Deposit Wallet for you: if the account wallet is a
smart wallet that is not deployed yet, finish setup on polymarket.com.

### Fill in `.env.local`

| Variable | Required | What it is |
| - | - | - |
| `POLYMARKET_PRIVATE_KEY` | key mode only | Signer key. Leave blank for wallet mode. Export it from your wallet, or from your Polymarket account settings for an email or Google login. |
| `POLYMARKET_WALLET_ADDRESS` | no | Override of the account wallet (key mode only). Normally found automatically. |
| `POLYMARKET_RELAYER_API_KEY` | no | Makes approvals and redeem gasless. See below. |
| `POLYMARKET_RELAYER_API_KEY_ADDRESS` | with the relayer key | The **Signer Address** shown next to that key. Set both or neither. |
| `POLYGON_RPC_URL` | no | Polygon JSON-RPC for wallet operations. Default `https://polygon-bor-rpc.publicnode.com`. It must accept batches of more than 10 requests; the SDK's built-in default does not. |
| `MAX_ORDER_USDC` | no | Server-side cap per buy, in pUSD. Default 25. |
| `AUTOMATION_ENABLED` | no | `true` turns on take-profit/stop-loss and TWAP rules, which place orders **without asking again**. Key mode only. Default off. |
| `AUTOMATION_FILE` | no | Where rules are saved. Default `.data/automation.json` (gitignored). |
| `PORT` | no | Default 3737. The server only listens on 127.0.0.1. |

### Relayer API key (optional)

A relayer key makes approvals and redeem gasless. It is optional:

- **With it**, those operations cost no POL, for every account type. The key's Signer Address
  should match your signer.
- **Without it**, EOA accounts pay POL (see the table). Safe and Deposit Wallet accounts cannot
  enable trading or redeem from this app; do that on polymarket.com (accounts made there usually
  have their approvals already) or add a key.
- A key-mode **EOA** account uses the POL path even if a relayer key is set.

To create one: sign in at polymarket.com, open **Settings → API Keys → Relayer API Keys**, create a
key, copy the **API Key** and the **Signer Address** into the two variables, and restart. Treat it
like a password: keep it only in `.env.local`. `npm run check` fails if it, or the private key,
ends up in the browser bundle.

### Check and run

```bash
npm run doctor   # read-only: location, wallet type, addresses, pUSD balance, close-only mode
npm run start    # http://127.0.0.1:3737
```

`npm run doctor` needs a private key in `.env.local`; in wallet mode, check the geoblock output
(it runs without a key), the account chip in the app, and the ticket instead.

### Fund the account

Send funds through Polymarket's bridge, not to the wallet address directly. **Portfolio →
Deposit** shows your bridge address for USDC or USDC.e on Polygon with the current minimum, a **QR
code** of exactly that address (black on white so it scans in any theme), and the account it
credits. The app only fetches the address; it never sends funds. Or get all your deposit
addresses yourself:

```bash
curl -X POST https://bridge.polymarket.com/deposit \
  -H 'Content-Type: application/json' \
  -d '{"address":"<account wallet>"}'
```

Send a supported token to the matching address (`evm` for Polygon, Arbitrum, Base, Ethereum and
other EVM chains; `svm` for Solana; `btc`; `tron`). USDC on Polygon has a $2 minimum; check
`https://bridge.polymarket.com/supported-assets` for the current list and minimums before sending.
It arrives as pUSD, usually within minutes.

### Withdraw

**Withdraw** (account menu and Portfolio) sends pUSD out of the trading wallet through Polymarket's
bridge, the same way polymarket.com does. Pick a network (Polygon, Ethereum, Base, Arbitrum,
Optimism or BNB Smart Chain), a token (stablecoins first), paste the recipient address and an
amount. The dialog shows the bridge's estimate of what arrives and its fees, then a review with the
full recipient address. On confirm the app asks the bridge for a one-off address for that exact
destination and sends your pUSD to it; the bridge swaps it and pays the recipient, usually within
a minute or two.

- Check the recipient twice. Transfers cannot be reversed, and an exchange may not accept every
  token on every chain.
- The trading wallet itself and the zero address are refused. Each token has a minimum ($2, or $3
  on Ethereum).
- Same rules as Enable trading: gasless with a matching relayer key; EOA accounts pay POL; Safe and
  Deposit Wallet accounts without a relayer key withdraw on polymarket.com.
- If the result says **Submitted** rather than **Confirmed**, open the transaction link before
  trying again, or you may withdraw twice.

### Enable trading (once per wallet)

A new wallet cannot trade until it approves the exchange to use its pUSD and outcome tokens. The
dashboard shows **Trading is not enabled on this wallet yet** until then. Click **Enable
trading**, review, confirm. With a relayer key it is gasless and takes about 10 seconds. On an EOA
without one, your wallet asks you to confirm each transaction and you pay POL; if it stops partway
(out of POL, or you reject one), run it again and only the missing approvals are sent. The
approval state can take a few seconds to update.

### Run on a VPS (cheapest options, allowed region)

**AI prompt (copy-paste):** the VPS prompt is in [Three ways to get an allowed egress → 3.
VPS](#3-vps-in-an-allowed-region) above. It creates the user, installs Node 24, builds, installs
systemd, verifies the region with `npm run doctor`, and gives you the SSH tunnel command.

**AI prompt (copy-paste) — VPS in a close-only region, route it through a proxy on the box:**

```text
My VPS for the Local Polymarket Terminal is in a close-only region (<region>) and I cannot move it.
Route its Polymarket traffic through an HTTP proxy on the same host using Node's env proxy:
1. Set up the proxy/VPN client on the VPS (I will provide the proxy URL or WireGuard config).
2. Add to /etc/systemd/system/pmterm.service under [Service]:
   Environment=HTTPS_PROXY=http://127.0.0.1:<port>
   Environment=HTTP_PROXY=http://127.0.0.1:<port>
   Environment=NO_PROXY=127.0.0.1,localhost
   Environment=NODE_USE_ENV_PROXY=1
3. `sudo systemctl daemon-reload && sudo systemctl restart pmterm`.
4. Verify `npm run doctor` inside that environment shows an API-open country and close-only false.
5. Keep the firewall at TCP 22 only; never expose 3737; never place an order.
```

**Read this first.** Polymarket sees the VPS's IP address, not yours. Pick a region whose country
is **API-open** (Ireland `eu-west-1`, Stockholm, Amsterdam, Helsinki, Zurich, …; avoid US, UK,
Germany, France, Italy, Singapore, Australia, Canada, Brazil — those are close-only on the API).
This app's main purpose is geo access: running it on a VPS in an allowed region is a supported
way to trade from a restricted location (you are responsible for Polymarket's terms and your
local rules).

Cheapest usable plans (prices checked 2026-12-22; verify at the provider):

| Provider | Plan | Cost | Notes |
| - | - | - | - |
| Oracle Cloud Always Free | Ampere A1 (ARM), up to 4 OCPU / 24 GB | **$0** | Free ARM capacity is often scarce; card required; pick an allowed region. |
| Vultr | Cloud Compute 512 MB | **$3.50/mo** with IPv4 ($2.50 is IPv6-only) | Stockholm / Amsterdam / Helsinki. |
| AWS Lightsail | 512 MB / 2 vCPU | **$5/mo** with IPv4 ($3.50 IPv6-only) | `eu-west-1` (Ireland). |
| Hetzner | CAX11 / CX22 | ≈ €3.3–3.8/mo | Helsinki (Finland) is allowed. |
| DigitalOcean | Basic 512 MB | ≈ $4/mo | Amsterdam (API-open). |

1. Launch an Ubuntu 24.04 instance in an allowed region. Security group inbound: **only TCP 22
   from your IP**. Never open 3737. (On a 512 MB box, add 1–2 GB swap before `npm run build`.)
2. Create a user and install the app:

   ```bash
   sudo adduser --disabled-password pmterm
   sudo -iu pmterm
   # install nvm (see nvm's README), then:
   nvm install 24
   git clone https://github.com/AlphaArtrem/local-polymarket-terminal.git app && cd app
   npm ci && npm run build
   cp .env.example .env.local && chmod 600 .env.local
   npm run doctor        # read-only: confirm geoblock country is API-open and close-only false
   ```

3. Edit `.env.local` as `pmterm`. Prefer **wallet mode** on a VPS, so no key lives there. If you
   use a key, make it a dedicated wallet with a low balance (see [Two ways to sign](#two-ways-to-sign)).
4. Create `/etc/systemd/system/pmterm.service`:

   ```ini
   [Unit]
   Description=Local Polymarket terminal
   After=network-online.target

   [Service]
   User=pmterm
   WorkingDirectory=/home/pmterm/app
   Environment=NODE_ENV=production PORT=3737
   ExecStart=/bin/bash -lc 'source ~/.nvm/nvm.sh && nvm use 24 >/dev/null && exec npm run start'
   Restart=on-failure
   NoNewPrivileges=true
   PrivateTmp=true

   [Install]
   WantedBy=multi-user.target
   ```

   Then `sudo systemctl enable --now pmterm` and `journalctl -u pmterm -f`.
5. From your computer, open a tunnel and browse locally:

   ```bash
   ssh -N -L 3737:127.0.0.1:3737 pmterm@<host>
   # then open http://127.0.0.1:3737
   ```

   The local port **must equal `PORT`**, or the Host check answers 403. Your wallet extension
   signs on your computer; the VPS sends the orders.
6. Update with `git pull && npm ci && npm run build && sudo systemctl restart pmterm`. Wallet
   sessions end on restart; reconnect.
7. Automation (key mode only) keeps running while you are disconnected. Every restart begins
   paused; resume it on `/automation`.

## Trading

Open a market (`/market/<event-slug>`), pick a row, and use the ticket on the right.

- Choose Buy or Sell, the outcome, and Limit or Market. Limit takes a price in cents (snapped to the
  market's tick) and shares; Market BUY takes a pUSD amount, Market SELL takes shares. Sell has a Max
  button for the shares you hold.
- "Review order" opens a confirmation with the question, outcome, side, price, total and trading
  mode. Nothing is sent until you confirm.
- The server re-checks everything (tick, minimum size, `MAX_ORDER_USDC` cap on buys, held size)
  and rejects, rather than adjusts, a bad order.
- **Both sides are always offered.** There is no app-side geo gating; if Polymarket's CLOB
  refuses an order from a close-only/blocked connection, the ticket shows the venue error. To
  buy from a restricted location, use a VPN, a local proxy (`NODE_USE_ENV_PROXY=1`) or a VPS in
  an allowed region — see [Before you trade](#before-you-trade-which-geo-case-are-you-in).
- Cancel an open order from the Open orders tab on the dashboard.
- After a fill the ticket shows "Settling..." and refreshes your positions for about 20 seconds.
- Market orders spend at most the amount you enter including fees, and only fill within 5¢ of
  the best price at the time you place them.
- Limit orders can **expire** (1 hour, 1 day, 1 week or a custom time, at least 5 minutes ahead)
  and can be **post-only**: rejected instead of filling immediately against the book.

### Take-profit, stop-loss and TWAP (optional, off by default)

Polymarket only offers these for perps, so this app runs them itself. Set `AUTOMATION_ENABLED=true`
in `.env.local` and restart. Then use **⚙ Automate** under the ticket:

- **Take-profit / stop-loss**: sell up to N shares at market when the midpoint reaches a level you
  set (checked every 5 s; the trigger must hold on two checks in a row).
- **TWAP**: split a buy (pUSD) or sell (shares) into 2–50 market orders, one every 1–1440 minutes,
  optionally skipping slices while the price is beyond a limit.

What to know before you turn it on:

- Rules only run **while the app is running**. Nothing happens while it is stopped.
- After every restart automation is **paused**; resume it on `/automation`. On resume, rules are
  checked against the current price, so a stop already passed sells at once.
- Each order goes through the same server checks as the ticket (`MAX_ORDER_USDC`, held size,
  trading mode, 5¢ slippage bound). A refused order stops the rule; if an order call fails midway
  the rule stops too (it may or may not have been placed: check Open orders and Trades); three
  failures in a row pause everything.

### Keyboard shortcuts

| Keys | Action |
| - | - |
| ⌘K / Ctrl+K, `/` | Focus search |
| `g` then `m` / `p` / `a` | Go to Markets / Portfolio / Alerts |
| `b` / `s` | On a market: set the ticket to Buy / Sell and focus its first field |
| `y` / `n` | On a market: select the Yes / No outcome (first / second) |
| `?` | Show all shortcuts; single-key shortcuts can be switched off there |
| Esc | Close a dialog, leave the search box |

Shortcuts never review, confirm or place an order: that always takes a click. Single keys do
nothing while typing in a field or while any dialog (such as the order confirmation) is open.

### Export

**Export CSV** on each Portfolio tab downloads every row of that tab (up to 2,000) as
`polymarket-<tab>-<date>.csv`. Values are raw (prices as decimals, times in ISO-8601 UTC); cells
that start like a spreadsheet formula get a leading `'`.

## First live test

1. Use a connection the venue accepts (API-open country, or VPN/proxy/VPS in one). `npm run
   doctor` prints geoblock country, your wallet type, addresses, pUSD balance and
   `close-only mode: false`.
2. Open http://127.0.0.1:3737. The badge reads OK, there is no "Trading is not enabled" notice,
   and balance, positions and recent trades match your polymarket.com profile.
3. Paste `https://polymarket.com/event/next-ceo-of-nvidia`, pick a candidate, place a **5-share
   limit BUY well below the best bid** (so it cannot fill), confirm.
4. See it in the dashboard's Open orders tab, cancel it, see it disappear.
5. Only then try a small market order or a Sell.

## Troubleshooting

| Symptom | Cause and fix |
| - | - |
| API answers 401 `WALLET_NOT_CONNECTED` | Wallet mode, no session: click Connect wallet. |
| 409 `KEY_MODE` on connect | A private key is set, so the server signs; blank it to use a browser wallet. |
| 409 `NEEDS_POL` | The signer has under 0.02 POL for an EOA transaction; add POL. |
| 403 `AUTOMATION_NEEDS_KEY` | Automation needs `POLYMARKET_PRIVATE_KEY`. |
| 409 `OP_IN_PROGRESS` | A wallet operation is already waiting for your confirmation. |
| Connect: 403 `USER_REJECTED`, 503 `ACCOUNT_LOOKUP_FAILED`, 409 `WALLET_CONFIG`, 500 `CONNECT_FAILED` | You rejected the prompt; Polymarket's profile lookup failed (retry); the account wallet is misconfigured; or sign-in failed. |
| Enable trading: `RELAYER_KEY_REQUIRED` | Add a Relayer API key (see Relayer API key) and restart, or enable trading on polymarket.com. |
| Enable trading: `Polymarket request failed`, log mentions an RPC `status 400` | `POLYGON_RPC_URL` points at an RPC that rejects large batches; use the default or another provider. |
| Balance 0 after a deposit | Check `https://bridge.polymarket.com/status/<your evm deposit address>`; deposits below the minimum are not processed. |
| Order rejected by the venue (`VENUE_*`) | Polymarket's CLOB judges your connection's location; app-side gating is disabled, so use a VPN, local proxy (`NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY`) or a VPS in an allowed region — see [website/docs/geo-access/which-case.mdx](website/docs/geo-access/which-case.mdx). |
| VPS order rejected | The VPS region is close-only (e.g. Frankfurt, London, Ashburn, Singapore). Move to Ireland/Stockholm/Amsterdam/Helsinki, or proxy the VPS. |

## Update, verify and troubleshoot with AI

**AI prompt (copy-paste):**

```text
Maintain this Local Polymarket Terminal checkout.
1. `git pull`, `npm ci`, `npm run check` (typecheck, lint, tests, build, bundle secret scan).
2. Run `npm run doctor` (read-only) and report geoblock country, close-only mode, wallet type, balance.
3. Restart the server (local `npm run start`, or `sudo systemctl restart pmterm` on a VPS).
4. If an order is refused by the venue (`VENUE_*`), check the geoblock country and recommend
   VPN / local proxy (NODE_USE_ENV_PROXY=1 + HTTPS_PROXY) / allowed-region VPS per website/docs/geo-access/which-case.mdx.
   Do not re-add app-side jurisdiction gating.
5. Never place, sign or submit a live order; never print secrets.
```

**AI prompt (copy-paste) — one-shot "do everything":**

```text
Set up the Local Polymarket Terminal for me end-to-end with minimal manual work.
Read README.md and website/docs/geo-access/which-case.mdx first. Then:
1. Check Node 24, `npm ci`, prepare `.env.local` (`chmod 600`).
2. Ask me: browser wallet or private key? (default browser wallet). If key, ask me to paste a
   dedicated low-balance key into .env.local; never echo it.
3. `curl -s https://polymarket.com/api/geoblock`; tell me if my country is API-open, close-only or
   blocked. If restricted, ask whether I want a system VPN, a local HTTP proxy (NODE_USE_ENV_PROXY=1
   + HTTPS_PROXY), or a VPS in an allowed region; follow website/docs/geo-access/which-case.mdx for the chosen path.
4. Build and start the app, verify http://127.0.0.1:3737, run `npm run doctor` in key mode.
5. Walk me through Connect wallet / Enable trading, and the verification checklist (small limit BUY
   below best bid, cancel it).
6. Never place, sign or submit a live order for me. Report verified vs assumed and anything failed.
```

The prompts keep the safety rules: the assistant never places, signs or submits a live order, and
never prints secrets.

## Disclaimer

This is an independent project, not affiliated with or endorsed by Polymarket. It trades real
money with your own keys; use it at your own risk. Using a VPN, proxy or VPS in another region
to reach Polymarket is your own decision — check Polymarket's terms and the rules that apply to
you.

## License

[MIT](LICENSE)
