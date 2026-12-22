---
sidebar_position: 3
title: Take-profit, stop-loss and TWAP
---

# Take-profit, stop-loss and TWAP (optional, off by default)

Polymarket only offers these for perps, so this app runs them itself. This guide turns them on,
creates a rule, and shows how to watch and stop it.

- **Take-profit / stop-loss (TP/SL)**: sell up to N shares at market when the midpoint reaches a
  level you set (checked every 5 s; the trigger must hold on two checks in a row).
- **TWAP**: split a buy (pUSD) or sell (shares) into 2-50 market orders, one every 1-1440 minutes,
  optionally skipping slices while the price is beyond a limit.

## Before you start

- You need **key mode**: `POLYMARKET_PRIVATE_KEY` set in `.env.local` (see
  [Account types](../setup/account-types.md) and [Signing](../setup/signing.mdx)). A browser wallet
  cannot run rules, because nothing signs while the app is unattended.
- Rules only run **while the app is running**. Nothing happens while it is stopped.

## 1. Turn it on

1. In `.env.local` set `AUTOMATION_ENABLED=true`.
2. Optional: set `AUTOMATION_FILE` to choose where rules are stored (default `.data/automation.json`).
3. Restart the app.

## 2. Resume after every restart

After every restart, automation is **paused** if any rule is armed. Open `/automation` and click
**Resume**, then confirm. On resume, rules are checked against the current price at once, so a stop
that was already passed sells immediately, without asking again.

## 3. Create a take-profit / stop-loss rule

You need shares of the outcome. Without them the form says you hold none.

1. Open the market and the outcome you hold.
2. In the ticket choose the **Pro** tab, then **TP / SL**.
3. Enter **Take profit ¢**, **Stop loss ¢**, or both. Take profit must be above the current price,
   stop loss below it, and stop loss below take profit.
4. Set **Shares** (up to what you hold; **Max** fills it).
5. Click **Review automation rule**.

## 4. Create a TWAP rule

1. In the **Pro** tab choose **TWAP**.
2. Pick **Side**: Buy (total in pUSD) or Sell (total in shares).
3. Enter **Total**, **Slices** (2-50) and **Every** (1-1440 min). A preview shows the size per
   slice and the rough duration.
4. Optional: **Price limit ¢**. Slices are skipped while the price is beyond it.
5. Click **Review automation rule**.

![Pro tab with the TWAP form: side, total, slices, interval and price limit](/img/screenshots/automate-twap.png)

## 5. Confirm

The **Arm automation rule?** dialog shows the market, the rule and what happens. Click **Arm rule**
to start it, or cancel to leave nothing armed. Up to 50 rules can be armed at once.

## 6. Monitor on `/automation`

The page shows **Running · N armed**, or a paused banner with **Resume**. The table lists each rule
with its status (Armed, Firing, Done, Cancelled, Error), progress (TWAP: slices done and the next
one), and last price. **Executions** opens the orders the rule placed.

![Automation page with armed take-profit/stop-loss and TWAP rules, progress and executions](/img/screenshots/automation.png)

## 7. Pause, cancel, remove

- **Pause all** stops every rule from firing until you resume.
- **Cancel** on an armed rule stops it (after a confirmation).
- **Remove** deletes a finished, cancelled or errored rule from the list.

## Turn it off

Set `AUTOMATION_ENABLED=false` (or remove it) and restart. `/automation` then says automation is
switched off and no rule runs.

## What to know about failures

- Each order goes through the same server checks as the ticket (`MAX_ORDER_USDC`, held size,
  trading mode, 5¢ slippage bound). A refused order stops the rule.
- If an order call fails midway, the rule stops too. The order may or may not have been placed:
  check Open orders and Trades before creating the rule again.
- A rule stops after 3 thrown errors (network, rate limit). Three failed firings in a row pause
  everything.
- If the app crashes while a rule is placing an order, that rule comes back as an error and is
  never fired again.
