---
sidebar_position: 11
title: FAQ
---

# FAQ

## Is this legal where I live?

We cannot tell you. This is an independent project, not affiliated with Polymarket, and it gives
no legal advice. The app does not gate by country; Polymarket's CLOB decides by the IP address that
reaches it, and Polymarket's terms and your local rules still apply. Using a VPN, proxy or VPS to
reach Polymarket is your own decision. See the [Disclaimer](./intro/disclaimer.md) and
[Which case are you in?](./geo-access/which-case.mdx).

## Does it ever touch my key?

In wallet mode (the default) there is no private key on disk or on the server: your wallet
extension signs each order on your own machine. In key mode the server reads your key from
`.env.local` and signs locally; it is never sent to the browser or to any third party, and
`npm run check` scans the client bundle for it. See [Key handling](./security/key-handling.md).

## Why not just use polymarket.com?

You can. USP is for when you want a local, self-hosted terminal: it calls Polymarket's APIs
directly (so frontend-only restrictions such as IE, JP, NL and KR do not apply), lets you pick your
own egress (VPN, proxy or a VPS in an allowed region), adds server-side order caps, price alerts,
take-profit / stop-loss / TWAP automation, CSV export, and has no telemetry.
