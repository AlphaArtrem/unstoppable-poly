---
sidebar_position: 2
title: Trading
---

# Trading

Open a market (`/market/<event-slug>`), pick a row, and use the ticket on the right.

- Choose Buy or Sell, the outcome, and Limit or Market. Limit takes a price in cents (snapped to the
  market's tick) and shares; Market BUY takes a pUSD amount, Market SELL takes shares. Sell has a Max
  button for the shares you hold.
- "Review order" opens a confirmation with the question, outcome, side, price, total and trading
  mode. Nothing is sent until you confirm.
- The server re-checks everything (tick, minimum size, `MAX_ORDER_USDC` cap on buys, held size)
  and rejects, rather than adjusts, a bad order.
- **Both sides are always offered.** There is no app-side geo gating; if Polymarket's CLOB
  refuses an order from a close-only or blocked connection, the ticket shows the venue error. To
  buy from a restricted location, use a VPN, a local proxy (`NODE_USE_ENV_PROXY=1`) or a VPS in
  an allowed region: see [Which case are you in?](../geo-access/which-case.mdx).
- Cancel an open order from the Open orders tab on the dashboard.
- After a fill the ticket shows "Settling..." and refreshes your positions for about 20 seconds.
- Market orders spend at most the amount you enter including fees, and only fill within 5¢ of
  the best price at the time you place them.
- Limit orders can **expire** (1 hour, 1 day, 1 week or a custom time, at least 5 minutes ahead)
  and can be **post-only**: rejected instead of filling immediately against the book.
