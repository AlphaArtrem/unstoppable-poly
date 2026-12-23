---
sidebar_position: 9
title: On a phone
---

# On a phone

At 900 px wide or less (phones, and tablets held upright) the terminal switches to a touch layout.
It has the same features as the wide layout.

- **Bottom bar**: Markets, Portfolio, Leaderboard, Alerts and Automation. The balance button at the top
  right opens the account menu with Deposit and Withdraw.
- **Trading**: a market page keeps **Buy Yes** and **Buy No** at the bottom of the screen. Either one opens
  the ticket; it sends nothing. You still review the order and confirm it.
- **Selling**: open the ticket and choose **Sell**, or tap **Close** on a position.
- **Choosing an outcome**: tap the outcome name under the event title for the full list with a filter.
- **Lists**: positions, orders, trades, alerts and rules show as cards instead of tables.
- **Leaving a market**: tap the logo or **Markets** above the title. The bottom bar is hidden there to make
  room for the Buy buttons.

## Reaching the app from a phone

The app listens on `127.0.0.1` only, so a phone cannot open it over Wi-Fi or the internet. Do not change
that or open port 3737: anyone who reached it could trade with your key.

Use an SSH app with local port forwarding, the same way as the
[VPS tunnel](../server/vps-deployment.mdx): forward local port 3737 to `127.0.0.1:3737` on the machine that
runs USP, then open `http://127.0.0.1:3737` in the phone's browser. The local port must equal `PORT`.

Phone wallet apps are not supported, so use [key mode](../setup/signing.mdx) there.
