# AI assistant prompts (copy-paste)

These prompts let an AI coding assistant (Claude Code, OpenCode, Cursor, Antigravity, Codex,
Gemini CLI, …) do the setup for you with as little manual work as possible. Paste the whole
block into the assistant in the repository folder (or anywhere, for the VPS prompts — the
assistant will SSH or give you commands).

Rules the prompts already include, because they matter:

- The assistant may install, build, edit `.env.local` (without printing secrets), run
  `npm run doctor`, and manage systemd — but **must never place, sign or submit a live order**
  unless you explicitly ask. Only you place orders.
- The private key is only typed into `.env.local` by you (or the assistant asks you to paste it
  into a local file); the assistant never echoes it in output, logs or commits.

---

## 1. Install and run locally (recommended: browser wallet)

```text
You are setting up the Local Polymarket Terminal in this repository on my computer.
Goal: a working local instance at http://127.0.0.1:3737 using BROWSER WALLET mode (no private key on disk).

Do this:
1. Check Node: run `node -v`. If it is not 24.x, install/use Node 24 (nvm: `nvm install 24 && nvm use 24`). Read .nvmrc.
2. Run `npm ci`, then `cp .env.example .env.local` if .env.local does not exist, and `chmod 600 .env.local`.
   Leave POLYMARKET_PRIVATE_KEY blank. Set MAX_ORDER_USDC=25 unless it is already set.
3. Run `npm run build` and start the production server with `npm run start` (background), then check
   http://127.0.0.1:3737 responds.
4. Run `curl -s https://polymarket.com/api/geoblock` and tell me the country/blocked fields and whether
   that country is API-open (see docs/external-facts.md F1-F3). Do NOT block or gate the app; the app
   always offers Buy and Sell and the CLOB decides by IP.
5. Tell me the exact URL to open and the one-time steps in the UI: click Connect wallet, pick my
   EIP-6963 extension on Polygon, sign "Sign in to Polymarket", then Enable trading if shown.
6. Do not place, sign or submit any order. Do not print .env.local values. Report what passed/failed.
```

## 2. Install and run locally (private key mode, for automation)

```text
You are setting up the Local Polymarket Terminal in this repository on my computer.
Goal: a working local instance at http://127.0.0.1:3737 using KEY MODE (server-side key) so automation works.

Do this:
1. Check Node: run `node -v`. If it is not 24.x, use nvm: `nvm install 24 && nvm use 24`.
2. Run `npm ci`. If .env.local is missing, `cp .env.example .env.local && chmod 600 .env.local`.
3. Ask me to paste a DEDICATED low-balance wallet's private key (0x + 64 hex) and write it to
   POLYMARKET_PRIVATE_KEY in .env.local. Never echo it, never commit it, never put it in a NEXT_PUBLIC_ var.
   Leave POLYMARKET_WALLET_ADDRESS blank unless I give you an override. Keep MAX_ORDER_USDC=25.
   Leave AUTOMATION_ENABLED=false until I ask to turn it on.
4. Run `npm run doctor` (read-only) and show me: mode, wallet type, wallet source, gasless, pUSD balance,
   geoblock country, close-only mode. Redact addresses to first/last 4 chars if you like.
5. Run `npm run build` and start with `npm run start` (background), verify http://127.0.0.1:3737 responds.
6. Tell me to check the header and Enable trading if the wallet is not approved yet.
7. Never place, sign or submit an order. Never print the private key or relayer key.
```

## 3. Check my location and choose VPN / proxy / VPS

```text
Check whether this machine can trade on Polymarket's API right now.
1. Run `curl -s https://polymarket.com/api/geoblock` and report country, region, blocked.
2. Compare with Polymarket's restricted list in docs/external-facts.md (F1-F3) and
   https://docs.polymarket.com/developers/CLOB/geoblock.
3. Tell me which case I am in:
   - API-open (works out of the box; frontend-only countries like IE/JP/NL/KR are API-open),
   - close-only on the API (Sell works, Buy needs an allowed egress),
   - blocked (no orders; needs an allowed egress).
4. If I need an allowed egress, recommend the cheapest option for me between: a system VPN, a local
   HTTP proxy with Node's env proxy (`NODE_USE_ENV_PROXY=1`, `HTTPS_PROXY=http://127.0.0.1:<port>`),
   or a VPS in an allowed region (Oracle Always Free ARM, Vultr $3.50 IPv4, AWS Lightsail $5 in
   eu-west-1). Ask me which I prefer.
5. Do not change app code or re-add jurisdiction gating.
```

## 4. Run locally through a proxy (Node env proxy)

```text
Configure this repository to run through my local HTTP proxy without a system-wide VPN.
Ask me for the proxy URL (default http://127.0.0.1:7890) and verify it works.
Then:
1. Export in the shell (not .env.local): HTTPS_PROXY=<proxy>, HTTP_PROXY=<proxy>,
   NO_PROXY=127.0.0.1,localhost, NODE_USE_ENV_PROXY=1.
2. Confirm Node is 24+ and that `npm run doctor` reports an API-open geoblock country.
3. Start the app (`npm run start`) in that same shell environment and verify http://127.0.0.1:3737.
4. If the proxy is SOCKS-only, tell me to use a system VPN or a local HTTP proxy in front of it.
   Do not place any order.
```

## 5. Deploy on a VPS (cheapest, allowed region) — assistant does it

```text
Deploy the Local Polymarket Terminal on a fresh Ubuntu 24.04 VPS for me.
Provider/plan: <Oracle Cloud Always Free ARM | Vultr Cloud Compute $3.50 IPv4 | AWS Lightsail $5 | other>.
Region: choose one whose country is API-open for Polymarket (prefer Ireland eu-west-1 / Stockholm /
Amsterdam / Helsinki; avoid US, UK, Germany, France, Italy, Singapore, Australia, Canada, Brazil).
Host: <user@ip or ssh alias>. I will approve SSH/sudo steps.

Requirements:
1. Security group/firewall: inbound ONLY TCP 22 (from my IP if possible). Never open 3737.
2. On the host: create user `pmterm`, install nvm + Node 24, clone
   https://github.com/AlphaArtrem/local-polymarket-terminal.git to /home/pmterm/app, `npm ci`, `npm run build`,
   `cp .env.example .env.local && chmod 600 .env.local`.
   If RAM is 512 MB, add 1-2 GB swap before building (or build on a larger box).
3. Signing mode: <wallet mode — recommended, leave POLYMARKET_PRIVATE_KEY blank | key mode — I will paste a
   dedicated low-balance key>. Set MAX_ORDER_USDC=25.
4. Install /etc/systemd/system/pmterm.service exactly as in docs/geo-access.md section 4 (User=pmterm,
   WorkingDirectory=/home/pmterm/app, PORT=3737, `ExecStart=/bin/bash -lc 'source ~/.nvm/nvm.sh && nvm use 24
   >/dev/null && exec npm run start'`, Restart=on-failure, NoNewPrivileges, PrivateTmp), enable and start it.
5. Verify on the host: `npm run doctor` (read-only) shows an API-open country and close-only mode false
   (or tells me the region is wrong and suggests another). Check `systemctl status pmterm`.
6. Give me the exact SSH tunnel command: `ssh -N -L 3737:127.0.0.1:3737 pmterm@<host>` and say to open
   http://127.0.0.1:3737. Remind me: in wallet mode the extension signs on my computer; the VPS sends orders.
7. Never expose port 3737 publicly, never place/sign an order, never print secrets. Report every command
   that failed and why.
```

## 6. Deploy on a VPS with a VPN/proxy on the box (if the region is close-only)

```text
My VPS for the Local Polymarket Terminal is in a close-only region (<region>), and I cannot move it.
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

## 7. Update, verify, and troubleshoot

```text
Maintain this Local Polymarket Terminal checkout.
1. `git pull`, `npm ci`, `npm run check` (typecheck, lint, tests, build, bundle secret scan).
2. Run `npm run doctor` (read-only) and report geoblock country, close-only mode, wallet type, balance.
3. Restart the server (local `npm run start`, or `sudo systemctl restart pmterm` on a VPS).
4. If an order is refused by the venue (`VENUE_*`), check the geoblock country and recommend VPN/proxy/
   allowed-region VPS per docs/geo-access.md. Do not re-add app-side jurisdiction gating.
5. Never place, sign or submit a live order; never print secrets.
```

## 8. One-shot "do everything" prompt

```text
Set up the Local Polymarket Terminal for me end-to-end with minimal manual work.
Read README.md and docs/geo-access.md first. Then:
1. Check Node 24, run `npm ci`, prepare `.env.local` (`chmod 600`).
2. Ask me: browser wallet or private key? (default browser wallet). If key, ask me to paste a dedicated
   low-balance key into .env.local; never echo it.
3. Run `curl -s https://polymarket.com/api/geoblock` and tell me if my country is API-open, close-only,
   or blocked. If restricted, ask whether I want a system VPN, a local HTTP proxy (NODE_USE_ENV_PROXY=1 +
   HTTPS_PROXY), or a VPS in an allowed region; follow docs/geo-access.md for the chosen path.
4. Build and start the app, verify http://127.0.0.1:3737, run `npm run doctor` if key mode.
5. Walk me through Connect wallet / Enable trading, and give me the verification checklist (small limit
   BUY below best bid, cancel it).
6. Never place, sign or submit a live order for me. Report verified vs assumed, and anything that failed.
```
