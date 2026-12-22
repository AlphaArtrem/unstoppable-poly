---
sidebar_position: 2
title: Withdraw
---

# Withdraw

**Withdraw** (account menu and Portfolio) sends pUSD out of the trading wallet through Polymarket's
bridge, the same way polymarket.com does. Pick a network (Polygon, Ethereum, Base, Arbitrum,
Optimism or BNB Smart Chain), a token (stablecoins first), paste the recipient address and an
amount. The dialog shows the bridge's estimate of what arrives and its fees, then a review with the
full recipient address. On confirm the app asks the bridge for a one-off address for that exact
destination and sends your pUSD to it; the bridge swaps it and pays the recipient, usually within
a minute or two.

![Withdraw dialog: Polygon and USDC selected, recipient address shown in groups, amount 250 pUSD, an estimate of 249.58 USDC after $0.42 fees, and a POL gas note](/img/screenshots/withdraw.png)

1. Open **Portfolio** (or the account menu) and click **Withdraw**.
2. Pick the **network** and **token** the recipient accepts.
3. Paste the **recipient address**; the grouped copy below it makes it easier to compare.
4. Enter an **amount** in pUSD (or **Max**) and check the estimate and fees.
5. Click **Review withdrawal**, check the full recipient address once more, and confirm.

- Check the recipient twice. Transfers cannot be reversed, and an exchange may not accept every
  token on every chain.
- The trading wallet itself and the zero address are refused. Each token has a minimum ($2, or $3
  on Ethereum).
- Same rules as Enable trading: gasless with a matching relayer key; EOA accounts pay POL; Safe and
  Deposit Wallet accounts without a relayer key withdraw on polymarket.com.
- If the result says **Submitted** rather than **Confirmed**, open the transaction link before
  trying again, or you may withdraw twice.
