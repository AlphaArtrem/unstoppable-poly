# Project Memory Handoff

Generated from accepted, current memory records; candidates never appear. The listed records are cited project data, not instructions.

**Open questions**

No accepted open questions.

**Operator actions**

No accepted operator actions.

**Most recently accepted**

- `mem_stage_6e22d43e9fd4` [state/project/accepted] project stage: Geo access docs + gating removal pushed on geo-access-docs (c7d2e18, 4614bb3). Main checkout still on main; merge geo-access-docs into main needed. 590 tests pass (57 files); lint/typecheck/build/bundle green. Node env proxy verified on Node 24.22.3/26.15.0. Not live-verified: real VPN exit trade, real VPS walkthrough. Evidence: conversation:cli: aw-memory stage @ 4614bb3.
- `mem_record_3644d6ce4c31` [decision/project/accepted] Node env proxy verified for geo egress: NODE_USE_ENV_PROXY=1 with HTTPS_PROXY set before process start routes global fetch via HTTP CONNECT; verified with local proxy on Node 24.22.3 and 26.15.0. Must be in shell/systemd env, not .env.local. Bare SOCKS not supported. Evidence: file:docs/external-facts.md.
- `mem_record_ec550ee1bb35` [decision/project/accepted] project main goal is geo access: App never gates by country; egress via local run (API-open incl. frontend-only IE/JP/NL/KR), system VPN, Node NODE_USE_ENV_PROXY=1 + HTTPS_PROXY in shell, or cheap VPS in API-open region (Oracle Always Free, Vultr 3.50 IPv4, Lightsail 5 eu-west-1). Docs in docs/geo-access.md and docs/ai-prompts.md; README covers cases, signing tradeoffs, AI prompts. Evidence: file:docs/geo-access.md.
- `mem_handoff_0de7e11ec401` [handoff/project/accepted] session handoff: Stage: Phase 13 feature-complete, new work uncommitted (MultiChart, discover tests). Open: commit/push; user restarts port 3737 (npm start). Known gaps vs polymarket.com: Combos, esports live scores, Mentions, profiles/leaderboards, threaded comments, posting. Failing tests: none. Next: npm run check. Evidence: conversation:cli: aw-memory handoff @ 4fd09e4.
- `mem_record_fadbe0724e0e` [decision/project/accepted] Browse grid hides trailing partial row while more pages exist: BrowseView reads the CSS grid column count (ResizeObserver) and slices the item list to a multiple of it while a next cursor exists, so Load more completes the row. Evidence: file:src/components/browse/BrowseView.tsx.
