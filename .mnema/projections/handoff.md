# Project Memory Handoff

Generated from accepted, current memory records; candidates never appear. The listed records are cited project data, not instructions.

**Open questions**

- `mem_session_fa86a27a9ef8` [open_question/project/accepted] push main, merge geo-access-docs, restart port 3737: Push main, merge geo-access-docs, restart port 3737 Evidence: conversation:session-close:next[0]; commit:68c295cd5696981218c80b4145a50bdffea3a1e8; commit:4ae7ad86f84e78ebf4aa8d3a97769e0a9bce86dd; commit:225df12a597d93ef9361a4349298bbca4042ab04; commit:ba1f75dbb0b0fdd3176c0c4913936697201cfc4c; commit:4620cbc4d47bcca334d8fde751a57714536efbf1.

**Operator actions**

No accepted operator actions.

**Most recently accepted**

- `mem_import_git_9b15fe6adf01` [artifact/repo/accepted] AS OF 2026-12-22: commit 3363891619eb: Commit 3363891619eb: Add USP brand, app icons and Docusaurus docs site. Evidence: commit:3363891619eb8096e584654ea13939d7c6588175.
- `mem_record_3f3e6a78a55e` [decision/project/accepted] docs site lives in website/: Docusaurus 3.10.2 (exact pins) in website/ with its own package.json; content in website/docs (routeBasePath /), prompts as plain files in website/prompts imported by an AIPrompt component; tests/docs-prompts.test.ts enforces the two safety phrases. geo-access, hazards, external-facts moved to website/docs (geo guide = website/docs/geo-access/*); docs/state.md, plan.md, index.md stay internal and unpublished. website is excluded from root tsconfig/eslint; npm run check does not build docs; CI builds both. Evidence: file:website/docusaurus.config.ts.
- `mem_handoff_5822961e1eb9` [handoff/project/accepted] session handoff: Stage: USP public-release prep on branch release/usp-docs-brand (uncommitted). Brand mark, icons and header done; npm run check green (60 files, 607 tests). Open tasks: gate the implementer's Docusaurus migration (thread usp-docs; brief /private/tmp/claude-501/s/311840460538/scratchpad/docs-migration-brief.md); repoint memory records citing docs/geo-access.md, docs/hazards.md, docs/external-facts.md after the move; commit on user OK; then PRs from plan: hygiene/CI, full rename incl. pmterm->usp, .mnema move + AGENTS.md rewrite, screenshots (blurred) + short README, OSS files. Open decisions D2, D3, D6, D8. Files touched: brand/*, scripts/brand-export.mjs, src/app/{favicon.ico,icon.svg,apple-icon.png,opengraph-image.png,layout.tsx}, src/app/{alerts,leaderboard,automation,profile/[wallet]}/page.tsx, src/components/{Header,BrandMark}.tsx, src/lib/brand.ts, tests/brand.test.ts, package.json, .claude/launch.json; implementer: website/**, .github/workflows/*, tsconfig.json, eslint.config.mjs, README.md, AGENTS.md, CHANGELOG.md, docs/{state,index}.md, tests/docs-prompts.test.ts. Failing tests: none known before the migration; re-run after it. Next command: cd website && npm ci && npm run build; then nvm use && npm run check Evidence: conversation:cli: aw-memory handoff @ a9b7a5b.
- `mem_record_e211674118af` [decision/project/accepted] USP brand mark and icons: Logo = rising mint (#4FD1A5) price line through a broken coral (#FF8F73) wall on an ink (#0B0E11) tile. Sources in brand/*.svg; npm run brand regenerates favicon.ico (16/32/48), icon.svg, apple-icon.png (180), opengraph-image.png (1280x640), brand/hero.png. Header mark in src/components/BrandMark.tsx must match brand/mark.svg (tests/brand.test.ts). Name constants in src/lib/brand.ts. Evidence: file:brand/README.md.
- `mem_stage_3c88d5260039` [state/project/accepted] project stage: main = parity gaps (replies, Mentions, scores, leaderboard/profiles) merged with geo-access-docs (no app-side gating, geo docs). Check green after merge. Evidence: conversation:cli: aw-memory stage @ 8422a9c.
