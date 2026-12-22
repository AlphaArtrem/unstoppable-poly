---
sidebar_position: 8
title: First live test checklist
---

# First live test

1. Use a connection the venue accepts (API-open country, or VPN/proxy/VPS in one). `npm run
   doctor` prints geoblock country, your wallet type, addresses, pUSD balance and
   `close-only mode: false`.
2. Open http://127.0.0.1:3737. The badge reads OK, there is no "Trading is not enabled" notice,
   and balance, positions and recent trades match your polymarket.com profile.
3. Paste `https://polymarket.com/event/next-ceo-of-nvidia`, pick a candidate, place a **5-share
   limit BUY well below the best bid** (so it cannot fill), confirm.
4. See it in the dashboard's Open orders tab, cancel it, see it disappear.
5. Only then try a small market order or a Sell.

You place this order yourself. An AI assistant must never place, sign or submit it for you.
