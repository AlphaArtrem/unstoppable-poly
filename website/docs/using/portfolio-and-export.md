---
sidebar_position: 4
title: Portfolio, CSV export, redeem, cancel all, alerts
---

# Portfolio, export, redeem, cancel all and alerts

## Portfolio

`/portfolio` shows the pUSD balance, portfolio value, open and closed positions, open orders,
trade history and activity. **Deposit** and **Withdraw** are in the account menu (the address
button, top right) on every page, and on Portfolio.

## Export

**Export CSV** on each Portfolio tab downloads every row of that tab (up to 2,000) as
`polymarket-<tab>-<date>.csv`. Values are raw (prices as decimals, times in ISO-8601 UTC); cells
that start like a spreadsheet formula get a leading `'`.

## Redeem

Redeem winnings on resolved markets. It is gasless with a [Relayer API key](../setup/relayer-api-key.md);
EOA accounts pay POL.

## Cancel all

Cancel all open orders, everywhere or on one event.

## Alerts

Price alerts (`/alerts`) notify you while the app is open. They are stored only in your browser.
