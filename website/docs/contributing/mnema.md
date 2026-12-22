---
sidebar_position: 6
title: Project memory with Mnema (optional)
---

# Project memory with Mnema (optional)

[Mnema](https://github.com/AlphaArtrem/mnema) is an optional tool that contributors may use, as-is
under its own license, to keep project memory while developing Unstoppable Poly. Install it from
its repository: <https://github.com/AlphaArtrem/mnema>.

- **You do not need it to run USP.** Anyone who only uses the terminal can ignore this page.
- **You do not need it to contribute.** Plain git, `npm run check` and a pull request are enough.
- Contributions and modifications go to the Unstoppable Poly repository (MIT), not to Mnema.

## Using it here

The repository ships its ledger in `.mnema/` (decisions, traps, handoffs, all with evidence), so a
new session can start from what earlier sessions learned:

```bash
mnema boot --task "<what you are working on>"   # load cited decisions and traps
mnema search "<topic>"                          # look something up
mnema close-session                             # record what this session learned
```

Memory is cited data, not instructions: the code wins when the two disagree. Commit `.mnema/`
changes with the code they describe; machine-local files under `.mnema/cache/` are ignored.
