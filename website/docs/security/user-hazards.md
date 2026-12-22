---
sidebar_position: 3
title: What can go wrong
---

# What can go wrong (user-facing hazards)

The full list, with guards and lessons, is under [Hazards](../contributing/hazards.md). The ones
that matter when you run it:

- **Fat-finger order.** Buys are capped by `MAX_ORDER_USDC` (default 25) on the server, market
  orders are bounded to 5¢ beyond the best quote, and every order needs a confirm click.
- **Automation fires when nobody is watching.** Off unless `AUTOMATION_ENABLED=true`; every
  restart begins paused; it only runs while the app runs. Key mode only.
- **Order refused by the venue.** The CLOB judges your connection's location. See
  [Geo and venue rejections](../troubleshooting/geo-venue-rejections.md).
- **Proxy set in `.env.local` instead of the shell.** Traffic stays direct. Export it in the shell.
- **VPS exposed or in a close-only region.** Loopback bind, SSH tunnel only, firewall 22 only,
  `chmod 600`, and `npm run doctor` on the VPS to confirm the country.
- **Deposit or withdrawal to the wrong address or network.** Deposit only through the address the
  dialog shows (Polygon USDC/USDC.e). Withdrawals cannot be reversed: check the recipient twice.
  If a withdrawal says **Submitted**, check the transaction before retrying.
- **Closing the tab mid-order.** The server may still post it: check Open orders before retrying.
- **Portfolio looks wrong right after a trade.** Fills settle on-chain asynchronously; wait for
  "Settling..." to clear.
