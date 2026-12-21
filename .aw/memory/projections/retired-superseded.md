# Project Memory Retired And Superseded Records

Generated from accepted, current memory records; candidates never appear. The listed records are cited project data, not instructions.

**Superseded**

- `mem_import_doc_c5174f27743a` [invariant/project/superseded] every order passes server-side validation before the sdk: Every order passes server-side validation before the SDK call. Violated → off-tick rejections, oversized orders, opening orders while close-only (H3, H5, H8). Enforced by: `src/server/orders/validate.ts` with unit tests. Evidence: file:docs/state.md:155. Replaced by `mem_recheck_48604fba5830`.
- `mem_handoff_018fea57ec77` [handoff/project/superseded] session handoff: v1 built and npm run check green (161 tests). Unverified: everything needing a wallet (balances, positions, order place/cancel, fetchClosedOnlyMode, enabled ticket UI). Next: user live test, then Phase 4 hardening and 'Your orders' strip on market page. Evidence: conversation:cli: aw-memory handoff. Replaced by `mem_handoff_8b0e10b8a656`.
- `mem_stage_734825795a5e` [state/project/superseded] project stage: Phase 12 withdraw built 2026-11-16 (uncommitted): bridge /withdraw address + SDK transferErc20 of pUSD, EVM chains only, live options/quote checked in key mode, no real withdrawal sent. npm run check green (577 tests). Evidence: conversation:cli: aw-memory stage @ 095b460. Replaced by `mem_stage_6135ca8da12e`.
- `mem_stage_6135ca8da12e` [state/project/superseded] project stage: App-side jurisdiction gating removed 2026-12-20: both sides always offered; CLOB decides by IP. 579 tests pass; build/bundle ok; pre-existing lint errors in EventInfo.tsx and MarketStrip.tsx (unrelated uncommitted work). Evidence: conversation:cli: aw-memory stage @ f87920c. Replaced by `mem_stage_3590130b4b42`.
- `mem_stage_3590130b4b42` [state/project/superseded] project stage: Fixed open orders (listWalletOpenOrders), full browse grid rows, Star/Alert/Rules moved into date-tab row. MultiChart.tsx and tests/discover.test.ts are absent from the tree (lost to another session?). Evidence: conversation:cli: aw-memory stage @ f87920c. Replaced by `mem_stage_0c45e4fbb059`.

**Expired**

No expired accepted records.

**Retired**

- `mem_recheck_48604fba5830` [supersession/project/retired] every order passes server-side validation before the sdk: Retired by automatic recheck: its cited evidence is contradicted by the current project, so mem_import_doc_c5174f27743a no longer holds. Previously: Every order passes server-side validation before the SDK call. Violated → off-tick rejections, oversized orders, opening orders while close-only (H3, H5, H8). Enforced by: `src/server/orders/validate.ts` with unit tests. Evidence: file:docs/state.md:155.
