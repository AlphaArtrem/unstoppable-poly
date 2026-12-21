# Project Memory Handoff

Generated from accepted, current memory records; candidates never appear. The listed records are cited project data, not instructions.

**Open questions**

No accepted open questions.

**Operator actions**

No accepted operator actions.

**Most recently accepted**

- `mem_handoff_8b0e10b8a656` [handoff/project/accepted] session handoff: Stage: Phase 13 pushed (4fd09e4). Open tasks: rebuild MultiChart (All outcomes chart) and tests/discover.test.ts (lost from tree); browser-verify Comments/Holders/Related tabs; user must restart port 3737 server (npm start) for new build. Failing tests: none (579 pass). Next: nvm use && npm run check. Evidence: conversation:cli: aw-memory handoff @ 4fd09e4.
- `mem_record_fadbe0724e0e` [decision/project/accepted] Browse grid hides trailing partial row while more pages exist: BrowseView reads the CSS grid column count (ResizeObserver) and slices the item list to a multiple of it while a next cursor exists, so Load more completes the row. Evidence: file:src/components/browse/BrowseView.tsx.
- `mem_stage_0c45e4fbb059` [state/project/accepted] project stage: Phase 13 committed and pushed (4fd09e4): open orders via listWalletOpenOrders, full browse grid rows, actions in date-tab row, ticket fills height. npm run check green (579 tests). MultiChart.tsx and tests/discover.test.ts missing from tree. Comments/Holders/Related tabs unverified in browser. Evidence: conversation:cli: aw-memory stage @ 4fd09e4.
- `mem_record_a6daba2b1fca` [decision/project/accepted] Recurring-market comments live on the Series thread: listComments with parentEntityType Series and the series id returns comments for recurring markets; the Event id returns empty. loadComments uses the Series thread when seriesId is known. Evidence: file:src/server/discover.ts.
- `mem_record_a8350dedc226` [trap/project/accepted] listOpenOrders throws on any open order: SDK 0.18.0 listOpenOrders (CLOB /data/orders) fails schema validation (associate_trades missing) whenever an order is open, so Open orders was empty with 502. getOpenOrders uses listWalletOpenOrders instead. Evidence: file:src/server/portfolio.ts.
