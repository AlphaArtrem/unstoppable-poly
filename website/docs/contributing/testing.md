---
sidebar_position: 3
title: Testing
---

# Testing

```bash
nvm use && npm run check   # typecheck + lint + vitest + build + client-bundle secret scan
npm run doctor             # read-only account and access status
```

- Tests mock the SDK. A test must never sign or submit a live order.
- Behaviour changes need tests that assert observable outcomes.
- `npm run check` also fails if the private key or relayer key ends up in the client bundle.
- The docs site has its own build: `npm run docs:build` (a broken link fails it). It is not part of
  `npm run check`; CI builds both.
- `tests/docs-prompts.test.ts` checks that every AI prompt in `website/prompts/` keeps the two
  safety phrases and has no stale names.
