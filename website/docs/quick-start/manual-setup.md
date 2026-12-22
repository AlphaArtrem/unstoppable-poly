---
sidebar_position: 2
title: Manual setup in 5 minutes
---

# Manual setup in 5 minutes

You need a Polymarket account, or a wallet you are happy to trade from as a plain account. The
terminal trades as that account; it does not create one.

```bash
nvm install 24 && nvm use      # Node 24 is required by the SDK
npm ci
cp .env.example .env.local     # .env.local is git-ignored; never commit it
chmod 600 .env.local
npm run build && npm run start # http://127.0.0.1:3737
```

Then:

1. Check your location: `curl -s https://polymarket.com/api/geoblock` and `npm run doctor`. If you
   need an allowed egress, see [Which case are you in?](../geo-access/which-case.mdx).
2. Pick how you sign: [Signing](../setup/signing.mdx). The default is a browser wallet (no key on disk).
3. [Enable trading](../funds/enable-trading.md) once per wallet, and [fund the account](../funds/deposit.md).
4. Run the [First live test checklist](../using/first-live-test.md).

`npm run dev` also works for development.
