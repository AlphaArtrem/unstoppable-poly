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

![Event page with price chart, order book and the Market ticket showing the per-order cap](/img/screenshots/event.png)

## Place a market order

1. Open a market and pick an outcome row.
2. In the ticket choose **Buy** or **Sell**, then the **Market** tab.
3. Enter a pUSD amount (Buy) or a number of shares (Sell; **Max** fills what you hold).
4. Check the average price and estimate under the fields, then click the button to review.
5. Read the confirmation (question, outcome, side, price, total, trading mode) and confirm. Nothing
   is sent before this step.

## Place a limit order

1. Choose Buy or Sell, then the **Limit** tab.
2. Enter a price in cents and a number of shares. The price must sit on the market's tick, and the
   size must be at least the market minimum (both shown under the form).
3. Set **Expires**: the default stays open until you cancel it (GTC); a preset or custom time makes
   it a good-till-date order (GTD, at least 5 minutes ahead).
4. Tick **Post only** if the order must rest on the book: it is rejected instead of filling at once.
5. Review and confirm.

![Limit tab of the ticket with price, shares, expiry and the post-only option](/img/screenshots/ticket-limit.png)

## Per-order cap

The ticket footer reads "Max $N per order". `MAX_ORDER_USDC` sets N, and the server rejects any buy
above it. Change it in `.env.local` and restart.
