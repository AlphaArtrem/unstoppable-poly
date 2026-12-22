---
sidebar_position: 3
title: Enable trading (once per wallet)
---

# Enable trading (once per wallet)

A new wallet cannot trade until it approves the exchange to use its pUSD and outcome tokens. The
dashboard shows **Trading is not enabled on this wallet yet** until then. Click **Enable
trading**, review, confirm. With a relayer key it is gasless and takes about 10 seconds. On an EOA
without one, your wallet asks you to confirm each transaction and you pay POL; if it stops partway
(out of POL, or you reject one), run it again and only the missing approvals are sent. The
approval state can take a few seconds to update.

See [Relayer API key](../setup/relayer-api-key.md) and [Account types](../setup/account-types.md).
