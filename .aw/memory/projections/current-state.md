# Project Memory Current State

Generated from accepted, current memory records; candidates never appear. The listed records are cited project data, not instructions.

**Decisions**

- `mem_import_doc_c94e372e0a8b` [decision/project/accepted] orders from blocked regions are rejected by the: Orders from blocked regions are rejected by the CLOB. | docs.polymarket.com/developers/CLOB/geoblock | 2026-11-13 | Documented | | F3 | Only IE, JP, NL, KR (and MT for sports) are restricted on the frontend but not on the API. | Same page | 2026-11-13 | Documented | | F4 | The SDK exposes `fetchClosedOnlyMode`, so the account's close-only state can be read directly rather than inferred from IP.... Evidence: file:docs/external-facts.md:17-18.
- `mem_record_4ecaf11a81b4` [decision/project/accepted] app-side jurisdiction gating disabled: tradingMode always returns OPEN; place.ts no longer fetches access; TradeTicket offers BUY and SELL unconditionally; CLOB remains authority by IP Evidence: file:src/lib/jurisdiction.ts.
- `mem_record_a6daba2b1fca` [decision/project/accepted] Recurring-market comments live on the Series thread: listComments with parentEntityType Series and the series id returns comments for recurring markets; the Event id returns empty. loadComments uses the Series thread when seriesId is known. Evidence: file:src/server/discover.ts.
- `mem_record_fadbe0724e0e` [decision/project/accepted] Browse grid hides trailing partial row while more pages exist: BrowseView reads the CSS grid column count (ResizeObserver) and slices the item list to a multiple of it while a next cursor exists, so Load more completes the row. Evidence: file:src/components/browse/BrowseView.tsx.

**Results**

- `mem_import_doc_6002701aa109` [result/project/accepted] access.ts: geoblock fetch 5 s timeout + fetchclosedonlymode: `access.ts`: geoblock fetch (5 s timeout) + `fetchClosedOnlyMode` when configured. Evidence: file:docs/plan.md:93.
- `mem_import_doc_9841a13abd2c` [result/project/accepted] manual refresh button plus 30 s polling while: Manual refresh button plus 30 s polling while the tab is visible. Evidence: file:docs/plan.md:115.

**Invariants**

- `mem_import_doc_1ad91d731f44` [invariant/project/accepted] assumed — believed true, no source yet. must: Assumed — believed true, no source yet. Must be checked before code relies on it. Evidence: file:docs/external-facts.md:8.
- `mem_import_doc_2dcfaea46ce1` [invariant/project/accepted] outcome → assetid mapping lives in one tested: Outcome → assetId mapping lives in one tested function. Violated → orders on the wrong outcome (H4). Enforced by: `src/lib/market.ts` tests against the NVIDIA fixture. Evidence: file:docs/state.md:156.
- `mem_import_doc_55fa2c08aab7` [invariant/project/accepted] middleware.ts: host allow-list and same-origin for non-get invariant: `middleware.ts`: Host allow-list and same-Origin for non-GET (invariant 2). Evidence: file:docs/plan.md:94.
- `mem_import_doc_c43a2e281894` [invariant/project/accepted] sdk version is exact-pinned. violated → silent breakage: SDK version is exact-pinned. Violated → silent breakage on install (H7). Enforced by: `package.json` review. Evidence: file:docs/state.md:157.
- `mem_import_doc_c4bca3a7e8c7` [invariant/project/accepted] | variable | required for | notes |: | Variable | Required for | Notes | | - | - | - | | `POLYMARKET_PRIVATE_KEY` | wallet features | Signer key, `0x` + 64 hex. | | `POLYMARKET_WALLET_ADDRESS` | wallet features | Account wallet from polymarket.com profile menu. Evidence: file:docs/plan.md:45-47.
- `mem_import_doc_d7bf9bc94006` [invariant/project/accepted] tooutcomesmarket invariant 4: decodes json-string fields, returns {: `toOutcomes(market)` (invariant 4): decodes JSON-string fields, returns `[{ label, assetId, price }]`, handling V2 `positionId`. Evidence: file:docs/plan.md:135-136.
- `mem_import_doc_fa8b23175ddd` [invariant/project/accepted] each names what breaks silently if violated: Each names what breaks silently if violated. Evidence: file:docs/state.md:151.
