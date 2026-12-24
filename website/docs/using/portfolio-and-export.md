---
sidebar_position: 4
title: Portfolio, CSV export, redeem and cancel all
---

# Portfolio, export, redeem and cancel all

## Portfolio

`/portfolio` shows the pUSD balance, portfolio value, open and closed positions, open orders,
trade history and activity. **Deposit** and **Withdraw** are in the account menu (the address
button, top right) on every page, and on Portfolio. For price alerts see
[Price alerts](./alerts.md).

![Portfolio with value, balance, PnL and automation tiles above the open positions tab](/img/screenshots/portfolio.png)

## Export a CSV

1. Open `/portfolio` and pick a tab.
2. Click **Export CSV** (on a phone, the download icon at the end of the tabs).

It downloads every row of that tab (up to 2,000) as `polymarket-<tab>-<date>.csv`. Values are raw
(prices as decimals, times in ISO-8601 UTC); cells that start like a spreadsheet formula get a
leading `'`.

## Cancel orders

1. Open the **Open orders** tab.
2. Cancel one order from its row, or click **Cancel all open orders** and confirm.

Cancel all is also available for the open orders of one event.

![Open orders tab with Cancel and Cancel all open orders](/img/screenshots/portfolio-orders.png)

## Redeem

When a market you hold has resolved, a banner on Portfolio offers **Redeem**. Click it to collect
the winnings. It is gasless with a [Relayer API key](../setup/relayer-api-key.md); EOA accounts pay
POL.
