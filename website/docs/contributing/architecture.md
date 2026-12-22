---
sidebar_position: 2
title: Architecture and folder map
---

# Architecture and folder map

```mermaid
flowchart TB
  UI[Browser: React client components] -->|fetch /api/*, no secrets| R[Next.js route handlers on 127.0.0.1]
  R --> E[src/server/env.ts: validated env, server-only]
  R --> P[src/server: public client + lazy secure client]
  R --> O[src/server/orders: validate + place]
  P --> SDK["@polymarket/client (pinned)"]
  SDK --> API[Gamma, CLOB, Data API v2, bridge]
```

| Path | What lives there |
| - | - |
| `src/app/` | Next.js pages and `/api/*` route handlers |
| `src/components/` | React components (client side, no secrets) |
| `src/lib/` | Shared pure helpers and types (formatting, parsing, CSV, shortcuts) |
| `src/server/` | Server-only code: env, SDK clients, orders, wallet sessions, automation |
| `scripts/` | `doctor`, bundle secret scan, brand export |
| `tests/` | Vitest tests; SDK calls are mocked; recorded fixtures in `tests/fixtures/` |
| `brand/` | Logo, hero image and brand rules |
| `website/` | This documentation site (Docusaurus) |

Middleware (`src/middleware.ts`) enforces the Host/Origin rules.
