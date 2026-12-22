---
sidebar_position: 6
title: npm run doctor
---

# Check and run

```bash
npm run doctor   # read-only: location, wallet type, addresses, pUSD balance, close-only mode
npm run start    # http://127.0.0.1:3737
```

`npm run doctor` is read-only: it never places or signs an order. It needs a private key in
`.env.local`; in wallet mode, check the geoblock output (it runs without a key), the account chip
in the app, and the ticket instead.
