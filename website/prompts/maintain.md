Maintain this Unstoppable Poly checkout.
1. `git pull`, `npm ci`, `npm run check` (typecheck, lint, tests, build, bundle secret scan).
2. Run `npm run doctor` (read-only) and report geoblock country, close-only mode, wallet type, balance.
3. Restart the server (local `npm run start`, or `sudo systemctl restart usp` on a VPS).
4. If an order is refused by the venue (`VENUE_*`), check the geoblock country and recommend
   VPN / local proxy (NODE_USE_ENV_PROXY=1 + HTTPS_PROXY) / allowed-region VPS per https://alphaartrem.github.io/unstoppable-poly/geo-access/which-case.
   Do not re-add app-side jurisdiction gating.
5. Never place, sign or submit a live order; never print secrets.
