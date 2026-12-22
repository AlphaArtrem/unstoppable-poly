---
sidebar_position: 2
title: Geo and venue rejections
---

# Geo and venue rejections

Polymarket's CLOB judges your connection's location; app-side gating is disabled, so use a VPN,
local proxy (`NODE_USE_ENV_PROXY=1` + `HTTPS_PROXY`) or a VPS in an allowed region.

| Symptom | Cause and fix |
| - | - |
| `VENUE_*` refusal on Buy; Sell works | Your egress IP is close-only or blocked. Use a [VPN](../geo-access/system-vpn.mdx), a [proxy](../geo-access/local-proxy.mdx), or a [VPS in an allowed region](../geo-access/vps.mdx). |
| `npm run doctor` shows the wrong country with a proxy | The proxy env was not set before the process started, or `.env.local` was used instead of the shell. Export `HTTPS_PROXY` and `NODE_USE_ENV_PROXY=1` in the shell (or systemd `Environment=`). |
| Env proxy seems ignored | Node 24+ only; `NODE_USE_ENV_PROXY=1` (or `--use-env-proxy`) must be set at process start; it expects an HTTP(S) proxy, not SOCKS. |
| Frontend works on polymarket.com but the app says blocked | The app does not gate; check the actual error. Frontend-only countries (IE/JP/NL/KR) are API-open, so they should trade. |
| VPS order rejected / Buy refused | The VPS region is close-only (e.g. Frankfurt, London, Ashburn, Singapore). Move to Ireland/Stockholm/Amsterdam/Helsinki, or [proxy the VPS](../geo-access/vps-via-proxy.mdx). |
| 403 from the app through the tunnel | Local tunnel port differs from `PORT`, or the Host header is not `127.0.0.1:<port>`/`localhost:<port>`. Use `-L 3737:127.0.0.1:3737` with default `PORT`. |
