Set up Unstoppable Poly in this repository on my computer.
Goal: a working local instance at http://127.0.0.1:3737 in BROWSER WALLET mode (no key on disk).
1. Check `node -v`; if not 24.x, `nvm install 24 && nvm use 24` (see .nvmrc).
2. `npm ci`; `cp .env.example .env.local` if missing; `chmod 600 .env.local`. Leave
   POLYMARKET_PRIVATE_KEY blank; keep MAX_ORDER_USDC=25. If I ever add a key, I paste it into
   .env.local myself: never paste it into this chat, never ask me for it, never read or print it.
3. `npm run build` then `npm run start` (background); verify http://127.0.0.1:3737 responds.
4. `curl -s https://polymarket.com/api/geoblock` and tell me the country and whether it is API-open
   (external facts F1-F3 at https://alphaartrem.github.io/unstoppable-poly/contributing/external-facts). Do NOT add app-side jurisdiction gating.
5. Tell me the URL and the UI steps: Connect wallet, pick my EIP-6963 extension on Polygon, sign
   "Sign in to Polymarket", Enable trading if shown.
6. Never place, sign or submit a live order; never print secrets (do not show .env.local values).
   Report passed/failed.
