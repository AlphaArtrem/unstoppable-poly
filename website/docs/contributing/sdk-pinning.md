---
sidebar_position: 4
title: SDK pinning rule
---

# SDK pinning rule

`@polymarket/client` is pre-1.0 and ships often (see [F8](./external-facts.md)); a caret range
upgrades silently into a breaking minor. It stays at an **exact** version in `package.json`.
Upgrading is its own change: update the pin, re-check the affected external facts, and re-test the
SDK `fetch` option behaviour (hazard H26).
