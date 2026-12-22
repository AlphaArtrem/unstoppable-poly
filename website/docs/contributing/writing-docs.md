---
sidebar_position: 8
title: Writing docs
---

# Writing docs

- These docs live in `website/docs/` (Docusaurus, Markdown/MDX). Preview: `npm run docs:dev`;
  production build: `npm run docs:build` (broken links and anchors fail the build).
- **Geo pages** (`website/docs/geo-access/`) are the source of truth for geo access. When
  Polymarket's restricted list or the cheapest VPS options change, update them (and
  [External facts](./external-facts.md)) together. Never claim a region is allowed without checking
  `https://polymarket.com/api/geoblock` or `npm run doctor`.
- **AI prompts** are plain-text files in `website/prompts/<slug>.md`, imported into pages with the
  `AIPrompt` component and listed on [All AI prompts](../ai-prompts.mdx). Every prompt must say
  "Never place, sign or submit a live order" and "never print secrets"; `npm test` checks it.
- Add a changelog line in `CHANGELOG.md` for every behaviour change.
- Name: "Unstoppable Poly" (USP). Do not use Polymarket's logo or colours.
