# Geo access: run this terminal from anywhere

The project's main goal is to let anyone reach Polymarket's prediction markets from any
location. The app itself never blocks or restricts trading by country: Buy and Sell are always
offered. What decides whether an order is accepted is **the IP address of the machine that talks
to Polymarket's API** — in a local run, that is your computer's egress IP (or a proxy you give
the Node process); on a VPS, it is the VPS's IP.

Because of that, there are four ways to run this terminal, depending on where you are:

| Your situation | What works | What to do |
| - | - | - |
| Your country is allowed on both the website and the API | Out of the box | Run locally, nothing else. |
| Frontend-only restriction (IE, JP, NL, KR; MT for sports) | Out of the box | Run locally. The website blocks the browser, but this app calls the API directly, and the API is open for these countries (F3). |
| API close-only or blocked (US, GB, AR, AU, CA, DE, FR, IT, SG, BR, …) | Needs an allowed egress IP | Use a VPN on your machine, route only this app through an HTTP proxy, or run on a VPS in an allowed region. You can still **sell/close** positions from a close-only IP; you need the allowed IP to **buy/open**. |
| OFAC-sanctioned (IR, SY, CU, KP, Crimea/Donetsk/Luhansk) | Needs an allowed egress IP | Same as above: VPN, proxy or VPS outside the blocked region. |

> Polymarket's CLOB remains the final authority. The app no longer gates by detected country,
> so a restricted connection may still get a `VENUE_*` refusal at placement time. This is the
> app surfacing the venue's answer, not an app-side block.
>
> **Terms and risk.** Using a VPN, proxy or VPS to reach Polymarket is your own decision and
> responsibility; check Polymarket's terms and the rules that apply to you. This project is not
> affiliated with Polymarket.

The current restricted list lives in Polymarket's docs: <https://docs.polymarket.com/developers/CLOB/geoblock>
(also recorded as F1–F3 in [external-facts.md](external-facts.md)). Polymarket's primary servers
are in `eu-west-2` (London); their docs name `eu-west-1` (Ireland) as the closest
non-georestricted region. Ireland is frontend-only restricted, so its API is open (F3).

---

## 1. Out of the box (no VPN, no VPS)

This is the normal local setup in [README.md](../README.md#run-locally). Nothing to configure.

```bash
nvm install 24 && nvm use
npm ci
cp .env.example .env.local && chmod 600 .env.local
npm run build && npm run start        # http://127.0.0.1:3737
```

Verify what Polymarket sees from your machine:

```bash
curl -s https://polymarket.com/api/geoblock
npm run doctor                         # read-only; prints geoblock country and close-only state
```

If `country` is allowed by the API (or frontend-only like IE/JP/NL/KR), you are done.

---

## 2. Local run through a VPN

A **system-wide VPN** (WireGuard, OpenVPN, a commercial VPN app, or a Tailscale exit node in an
allowed country) is the simplest route when your own country is close-only or blocked.

1. Connect the VPN and pick an exit in an allowed country (for example Ireland, Finland, Sweden,
   the Netherlands, Japan, South Korea — verify with the geoblock endpoint).
2. Check the exit before starting the app:

   ```bash
   curl -s https://polymarket.com/api/geoblock
   # expect country in an API-open region
   ```

3. Start the terminal normally (`npm run start`). Only the server's outbound calls to
   Polymarket matter; the browser talks to `127.0.0.1:3737`, so it does not need to be
   proxied separately.
4. Keep the VPN connected while the app runs, including while automation rules run (key mode).
   If the VPN drops, the app keeps working with the direct IP; new orders may be refused by the
   venue until the exit is back.

If you use split tunnelling, route Polymarket's hosts (`polymarket.com`,
`clob.polymarket.com`, `gamma-api.polymarket.com`, `data-api.polymarket.com`,
`bridge.polymarket.com`, `*.polymarket.com`) through the tunnel, or simply route the whole
machine while trading.

---

## 3. Local run through a proxy (no system-wide VPN)

Node 24 has a built-in env-proxy mode: when `NODE_USE_ENV_PROXY=1` is set **before the
process starts**, its `fetch` uses `HTTPS_PROXY` / `HTTP_PROXY` (and honours `NO_PROXY`).
The app's SDK client and bridge calls all go through global `fetch`, so this routes all
Polymarket traffic without a system-wide VPN. Verified on Node 24.22.3 and 26.15.0 with a
local HTTP CONNECT proxy (F47).

```bash
# Example: a local HTTP proxy on 127.0.0.1:7890 (Clash, Mihomo, an SSH -D + converter, etc.)
export HTTPS_PROXY=http://127.0.0.1:7890
export HTTP_PROXY=http://127.0.0.1:7890
export NO_PROXY=127.0.0.1,localhost
export NODE_USE_ENV_PROXY=1

npm run doctor          # should print the proxy exit's country
npm run start           # http://127.0.0.1:3737
```

Or as one line for the server only:

```bash
HTTPS_PROXY=http://127.0.0.1:7890 HTTP_PROXY=http://127.0.0.1:7890 \
  NO_PROXY=127.0.0.1,localhost NODE_USE_ENV_PROXY=1 npm run start
```

Notes:

- Set the variables in the **shell environment**, not in `.env.local`: Next.js loads
  `.env.local` after Node has already read the proxy settings. (Putting them in `.env.local`
  will not enable the env proxy.)
- `--use-env-proxy` on the Node command line is the flag equivalent of
  `NODE_USE_ENV_PROXY=1`.
- Node's env proxy expects an **HTTP(S) proxy** (it sends `CONNECT host:443`). A bare SOCKS
  proxy needs a local HTTP proxy in front of it, or use a system VPN instead.
- `NO_PROXY=127.0.0.1,localhost` keeps the app's own loopback traffic out of the proxy.
- With the proxy set, `npm run doctor` and the app both use the same egress.

---

## 4. Run on the cheapest VPS in an allowed region

Use a VPS when you want the terminal (and automation) to keep running while your computer is
off, or when you want a fixed egress IP in an allowed country. The VPS runs the server; you
reach it through an SSH tunnel from your computer, so the app still binds to `127.0.0.1` and is
never exposed to the internet.

### Choosing a region (the important part)

Pick a region whose **country is API-allowed**. Do not pick by price alone:

- **Allowed (API open):** Ireland (frontend-only restricted, API open), Finland, Sweden,
  Switzerland, Spain, Portugal, Norway, Denmark, Austria, Czechia, Estonia, Latvia, Lithuania,
  Romania, Bulgaria, Greece, Hungary, Croatia, and other countries not on Polymarket's
  restricted list. Ireland is the closest to Polymarket's `eu-west-2` servers per their docs.
- **Frontend-only (API open):** Ireland, Japan, Netherlands, South Korea (Malta for sports).
- **Close-only on the API (avoid):** United States, United Kingdom, Germany, France, Italy,
  Poland, Slovakia, Slovenia, Singapore, Australia, Canada (some provinces), Brazil,
  Argentina, New Zealand, Thailand, Taiwan, and the rest of the close-only list (F2).
- **Blocked completely (avoid):** Iran, Syria, Cuba, North Korea, Crimea/Donetsk/Luhansk.

Confirm the chosen region before committing by running `npm run doctor` on the VPS (or
`curl -s https://polymarket.com/api/geoblock` there) and checking `country` / `close-only mode`.

### Cheapest options (approximate, checked 2026-12-22; verify at the provider)

| Provider | Cheapest usable plan | Approx. cost | Region notes |
| - | - | - | - |
| **Oracle Cloud Always Free** | Ampere A1 Flex (ARM), up to 4 OCPU / 24 GB (Always Free allowance) | **$0** | Free ARM capacity is often scarce; a card is required for sign-up. Pick an allowed region (e.g. Stockholm/Amsterdam/Zurich where available; avoid Frankfurt/London). |
| **Vultr** | Cloud Compute 1 vCPU / 512 MB; $2.50 is IPv6-only, **$3.50 with IPv4** | $3.50/mo | Pick Stockholm, Amsterdam, Helsinki or another allowed region; avoid London/Frankfurt/Paris. |
| **AWS Lightsail** | 512 MB / 2 vCPU; $3.50 IPv6-only, **$5 with public IPv4** | $5/mo | `eu-west-1` (Ireland) or `eu-north-1` (Stockholm). Avoid London/Frankfurt/Paris. |
| **DigitalOcean** | Basic Droplet 512 MB / 1 vCPU | ~$4/mo | Amsterdam (API-open) is the safe EU pick; avoid London/Frankfurt. |
| **Hetzner Cloud** | CAX11 (ARM, 2 vCPU / 4 GB) or CX22 (x86) | ~€3.29–€3.79/mo | Helsinki (Finland) is allowed; Ashburn (US) and Singapore are close-only. |
| **AWS EC2** | `t4g.nano` / `t3.micro` + public IPv4 ($0.005/h ≈ $3.60/mo) | ~$6–$12/mo | Usually more expensive than Lightsail for the same job; use `eu-west-1`/`eu-north-1`. |

**Recommendation:** Oracle Cloud Always Free if you can get an ARM instance in an allowed
region (lowest cost, $0); otherwise Vultr at $3.50/mo with IPv4 in Stockholm/Helsinki/Amsterdam,
or Lightsail $5/mo in Ireland (`eu-west-1`) if you prefer AWS. An IPv6-only plan works only if
the VPS has working IPv6 egress to Polymarket's hosts; IPv4 is the safer default. This app
needs very little: one Node process, ~1 GB RAM is comfortable (512 MB works but leaves little
headroom for `next build`; build on a larger machine or add swap if needed).

### Step-by-step (Ubuntu 24.04, any provider)

1. **Create the instance** in an allowed region (see above), Ubuntu 24.04 LTS, smallest plan.
   Firewall / security group inbound: **only TCP 22 from your IP** (ideally your IP only).
   Never open 3737.
2. **Create a user and install Node 24 + the app** (copy-paste):

   ```bash
   sudo adduser --disabled-password pmterm
   sudo -iu pmterm
   # install nvm (see nvm's README), then:
   nvm install 24 && nvm use 24
   git clone https://github.com/AlphaArtrem/local-polymarket-terminal.git app
   cd app
   npm ci && npm run build
   cp .env.example .env.local && chmod 600 .env.local
   ```

3. **Fill in `.env.local` as `pmterm`** (never as root; keep `chmod 600`). Choose one signing
   mode — see [Signing modes](#5-signing-modes-security-and-tradeoffs) below. On a VPS, browser
   wallet mode is preferred because no private key lives on the server.
4. **Check the VPS egress**:

   ```bash
   npm run doctor        # read-only; geoblock country and close-only mode
   ```

   If `country` is close-only, recreate the instance in another allowed region (or route the
   VPS through a VPN/proxy; usually changing region is simpler and cheaper).
5. **Install the systemd service** at `/etc/systemd/system/pmterm.service`:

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

   Then:

   ```bash
   sudo systemctl enable --now pmterm
   journalctl -u pmterm -f
   ```

6. **Open a tunnel from your computer** and browse locally:

   ```bash
   ssh -N -L 3737:127.0.0.1:3737 pmterm@<host>
   # then open http://127.0.0.1:3737
   ```

   The local port **must equal `PORT`** (default 3737), or the Host check answers 403. In
   browser-wallet mode the wallet extension signs on your computer; the VPS sends the orders.
7. **Update later**:

   ```bash
   cd ~/app && git pull && npm ci && npm run build && sudo systemctl restart pmterm
   ```

   Wallet sessions end on restart; reconnect. Automation (key mode only) resumes paused after
   every restart; resume it on `/automation`.

### VPS with a proxy or VPN on the box (optional)

If your only cheap instance is in a close-only region (for example a free tier that is only
available in Frankfurt or Ashburn), you can keep the VPS and route its Polymarket traffic
through a VPN or HTTP proxy running on the same box:

```bash
# In the systemd unit, add:
# Environment=HTTPS_PROXY=http://127.0.0.1:7890
# Environment=HTTP_PROXY=http://127.0.0.1:7890
# Environment=NODE_USE_ENV_PROXY=1
```

This is the same Node env-proxy mechanism as section 3; verify with `npm run doctor` inside the
service environment.

---

## 5. Signing modes: security and tradeoffs

The app is in **key mode** when `POLYMARKET_PRIVATE_KEY` is set and in **wallet mode** when it
is blank. They are exclusive (`POST /api/wallet/session` answers 409 `KEY_MODE` in key mode).

### A. Browser wallet extension (wallet mode, recommended default)

Leave `POLYMARKET_PRIVATE_KEY` blank, open the app, click **Connect wallet** and pick an
EIP-6963 extension (MetaMask, Rabby, Phantom EVM, Trust, Coinbase, …) on Polygon.

- **How it is safe:** no private key on disk or on the server. You sign **Sign in to
  Polymarket** once per session; the server keeps the Polymarket L2 credentials in memory,
  tied to an HttpOnly SameSite=Strict cookie. Every order, approval and redeem is a real
  wallet prompt you read and approve on your own machine.
- **Session:** one session; idle 12 h, at most 24 h; a server restart ends it (reconnect).
  If you close the tab mid-order the server may still post it — check Open orders before
  retrying.
- **Best for:** local use, and any VPS (the key never leaves your computer). Works through
  the SSH tunnel: the extension signs locally, the VPS relays.
- **Tradeoffs:** you must approve each prompt; the browser and extension must be on the
  machine you browse from; **automation (TP/SL, TWAP) does not work** (it needs a key-mode
  server); a restart or 24 h ends the session; mobile/WalletConnect are not supported.

### B. Private key in `.env.local` (key mode)

Set `POLYMARKET_PRIVATE_KEY=0x…` (64 hex) in `.env.local`; the server signs everything and
the key never reaches the browser. `POLYMARKET_WALLET_ADDRESS` is optional (the account
wallet is found from the key/profile; set it only to force a specific wallet).

- **How to keep it safe:**
  - Use a **dedicated trading wallet** with only the funds you are willing to keep there, not
    your main wallet. Keep `MAX_ORDER_USDC` low.
  - `.env.local` is git-ignored; `chmod 600 .env.local`; never commit it, never paste the key
    into a shell history you share, never put it behind `NEXT_PUBLIC_`.
  - The key is read only in `src/server/env.ts` (`server-only`); `npm run check` greps the
    client bundle for the key, the relayer key and SDK server code (`scripts/check-bundle.mjs`).
  - `npm run doctor` and logs never print the key. Agents must never print env values.
  - On a VPS: only a dedicated low-balance key, file owned by `pmterm` (`600`), firewall 22
    only, SSH key login, no root login. If the server is compromised, the key can be drained —
    which is why browser-wallet mode is preferred on a VPS.
  - If the key may have leaked, move funds to a new wallet immediately; a leaked key cannot be
    revoked.
- **Best for:** unattended **automation** (take-profit, stop-loss, TWAP) and headless servers
  you control.
- **Tradeoffs:** the secret lives on the machine; the server can place orders without a prompt
  (especially with `AUTOMATION_ENABLED=true`); a compromise of the machine means loss of the
  wallet's funds; restart is required after changing the key.

### C. Quick comparison

| | Browser wallet (wallet mode) | Private key (key mode) |
| - | - | - |
| Key on disk / server | No | Yes, `.env.local` (`chmod 600`) |
| Prompt per order | Yes (extension) | No (server signs) |
| Automation (TP/SL, TWAP) | No | Yes (opt-in `AUTOMATION_ENABLED=true`) |
| Survives server restart | Reconnect | Yes |
| VPS friendly | Best (no key on VPS) | OK with a dedicated low-balance wallet |
| Blast radius if server compromised | Session only (≤ 24 h) | The key's wallet |
| Setup effort | Connect once | Export/import key into `.env.local` |

Relayer key (`POLYMARKET_RELAYER_API_KEY` + `_ADDRESS`) is optional in both modes; it makes
approvals and redeem gasless. Treat it like a password too, and keep it only in `.env.local`.

---

## 6. Verification checklist

1. `curl -s https://polymarket.com/api/geoblock` — or `npm run doctor` — shows an API-open
   country (or `close-only mode: false`).
2. `npm run doctor` prints the wallet type, addresses, pUSD balance and `close-only mode`.
3. Open `http://127.0.0.1:3737` (or the tunnel) and connect/sign in.
4. Place a **5-share limit BUY well below the best bid** on a liquid event (so it cannot fill),
   see it in Open orders, cancel it.
5. Only then try a small market order or a Sell.
6. From a close-only IP (for example without VPN), a Buy is offered by the app but the venue
   may reject it; a Sell of held shares can still work. With the allowed egress, a Buy is
   accepted.

---

## 7. Troubleshooting

| Symptom | Cause and fix |
| - | - |
| `VENUE_*` refusal on Buy; Sell works | Your egress IP is close-only or blocked. Use VPN (section 2), proxy (section 3), or a VPS in an allowed region (section 4). |
| `npm run doctor` shows the wrong country with a proxy | The proxy env was not set before the process started, or `.env.local` was used instead of the shell. Export `HTTPS_PROXY` and `NODE_USE_ENV_PROXY=1` in the shell (or systemd `Environment=`). |
| Env proxy seems ignored | Node 24+ only; `NODE_USE_ENV_PROXY=1` (or `--use-env-proxy`) must be set at process start; it expects an HTTP(S) proxy, not SOCKS. |
| Frontend works on polymarket.com but app says blocked | The app doesn't gate; check the actual error. Frontend-only countries (IE/JP/NL/KR) are API-open, so they should trade. |
| VPS Buy refused | The VPS region is close-only (e.g. Frankfurt, London, Ashburn, Singapore). Move to an allowed region (Ireland/Stockholm/Amsterdam/Helsinki) or proxy the VPS. |
| 403 from the app through the tunnel | Local tunnel port differs from `PORT`, or Host header is not `127.0.0.1:<port>`/`localhost:<port>`. Use `-L 3737:127.0.0.1:3737` with default `PORT`. |
| `409 NEEDS_POL` | EOA account needs ≥ 0.02 POL for approvals/redeem; add POL or add a relayer key. |
| `409 WALLET_NOT_CONNECTED` | Wallet mode with no session: click Connect wallet. |
| `409 KEY_MODE` on connect | A private key is set; blank it for wallet mode. |
