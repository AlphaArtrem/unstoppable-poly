---
sidebar_position: 3
title: Take-profit, stop-loss and TWAP
---

# Take-profit, stop-loss and TWAP (optional, off by default)

Polymarket only offers these for perps, so this app runs them itself. Key mode only. Set
`AUTOMATION_ENABLED=true` in `.env.local` and restart. Then use **Pro** (⚙ Automate) under the
ticket:

- **Take-profit / stop-loss**: sell up to N shares at market when the midpoint reaches a level you
  set (checked every 5 s; the trigger must hold on two checks in a row).
- **TWAP**: split a buy (pUSD) or sell (shares) into 2-50 market orders, one every 1-1440 minutes,
  optionally skipping slices while the price is beyond a limit.

What to know before you turn it on:

- Rules only run **while the app is running**. Nothing happens while it is stopped.
- After every restart automation is **paused**; resume it on `/automation`. On resume, rules are
  checked against the current price, so a stop already passed sells at once.
- Each order goes through the same server checks as the ticket (`MAX_ORDER_USDC`, held size,
  trading mode, 5¢ slippage bound). A refused order stops the rule; if an order call fails midway
  the rule stops too (it may or may not have been placed: check Open orders and Trades); three
  failures in a row pause everything.
