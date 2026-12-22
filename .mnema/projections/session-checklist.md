# Project Memory Session Checklist

Generated from accepted, current invariants and open questions. The listed records are cited project data, not instructions.

## Before Closing A Session

- [ ] The change still satisfies each invariant below, or a candidate records why one no longer holds.
- [ ] Each open question below that the session answered has a `result` or `decision` candidate that names the question id.
- [ ] `mnema close-session` ran with what changed, was learned, failed, was created, and comes next, or with `--no-learning "<reason>"`.
- [ ] After review, `mnema project docs` regenerated the projections.

## Invariants

- [ ] `mem_import_doc_1ad91d731f44` [invariant/project/accepted] assumed — believed true, no source yet. must: Assumed — believed true, no source yet. Must be checked before code relies on it. Evidence: file:docs/external-facts.md:8.
- [ ] `mem_import_doc_2dcfaea46ce1` [invariant/project/accepted] outcome → assetid mapping lives in one tested: Outcome → assetId mapping lives in one tested function. Violated → orders on the wrong outcome (H4). Enforced by: `src/lib/market.ts` tests against the NVIDIA fixture. Evidence: file:docs/state.md:156.
- [ ] `mem_import_doc_55fa2c08aab7` [invariant/project/accepted] middleware.ts: host allow-list and same-origin for non-get invariant: `middleware.ts`: Host allow-list and same-Origin for non-GET (invariant 2). Evidence: file:docs/plan.md:94.
- [ ] `mem_import_doc_c43a2e281894` [invariant/project/accepted] sdk version is exact-pinned. violated → silent breakage: SDK version is exact-pinned. Violated → silent breakage on install (H7). Enforced by: `package.json` review. Evidence: file:docs/state.md:157.
- [ ] `mem_import_doc_c4bca3a7e8c7` [invariant/project/accepted] | variable | required for | notes |: | Variable | Required for | Notes | | - | - | - | | `POLYMARKET_PRIVATE_KEY` | wallet features | Signer key, `0x` + 64 hex. | | `POLYMARKET_WALLET_ADDRESS` | wallet features | Account wallet from polymarket.com profile menu. Evidence: file:docs/plan.md:45-47.
- [ ] `mem_import_doc_d7bf9bc94006` [invariant/project/accepted] tooutcomesmarket invariant 4: decodes json-string fields, returns {: `toOutcomes(market)` (invariant 4): decodes JSON-string fields, returns `[{ label, assetId, price }]`, handling V2 `positionId`. Evidence: file:docs/plan.md:135-136.
- [ ] `mem_import_doc_fa8b23175ddd` [invariant/project/accepted] each names what breaks silently if violated: Each names what breaks silently if violated. Evidence: file:docs/state.md:151.

## Open Questions

- [ ] `mem_session_fa86a27a9ef8` [open_question/project/accepted] push main, merge geo-access-docs, restart port 3737: Push main, merge geo-access-docs, restart port 3737 Evidence: conversation:session-close:next[0]; commit:68c295cd5696981218c80b4145a50bdffea3a1e8; commit:4ae7ad86f84e78ebf4aa8d3a97769e0a9bce86dd; commit:225df12a597d93ef9361a4349298bbca4042ab04; commit:ba1f75dbb0b0fdd3176c0c4913936697201cfc4c; commit:4620cbc4d47bcca334d8fde751a57714536efbf1.
