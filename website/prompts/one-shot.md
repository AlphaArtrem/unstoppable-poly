Set up Unstoppable Poly for me end-to-end with minimal manual work.
Read the README and https://alphaartrem.github.io/unstoppable-poly/geo-access/which-case first. Then:
1. Check Node 24, `npm ci`, prepare `.env.local` (`chmod 600`).
2. Ask me: browser wallet or private key? (default browser wallet). If key, ask me to paste a
   dedicated low-balance key into .env.local; never echo it.
3. `curl -s https://polymarket.com/api/geoblock`; tell me if my country is API-open, close-only or
   blocked. If restricted, ask whether I want a system VPN, a local HTTP proxy (NODE_USE_ENV_PROXY=1
   + HTTPS_PROXY), or a VPS in an allowed region; follow the matching page under
   https://alphaartrem.github.io/unstoppable-poly/geo-access/which-case for the chosen path.
4. Build and start the app, verify http://127.0.0.1:3737, run `npm run doctor` in key mode.
5. Walk me through Connect wallet / Enable trading, and the verification checklist (small limit BUY
   below best bid, cancel it).
6. Never place, sign or submit a live order for me; never print secrets. Report verified vs assumed
   and anything failed.
