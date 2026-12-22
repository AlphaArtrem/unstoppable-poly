Set up Unstoppable Poly in this repository on my computer in KEY MODE
(server-side key) so automation works.
1. Check Node 24 (`node -v`, nvm if needed), run `npm ci`; if .env.local is missing,
   `cp .env.example .env.local && chmod 600 .env.local`.
2. Ask me to paste a DEDICATED low-balance wallet's private key (0x + 64 hex) and write it to
   POLYMARKET_PRIVATE_KEY in .env.local. Never echo it, never commit it, never use NEXT_PUBLIC_.
   Leave POLYMARKET_WALLET_ADDRESS blank unless I give an override; keep MAX_ORDER_USDC=25;
   leave AUTOMATION_ENABLED=false until I ask.
3. Run `npm run doctor` (read-only) and show: mode, wallet type, wallet source, gasless, pUSD
   balance, geoblock country, close-only mode (redact addresses if you like).
4. `npm run build` and `npm run start` (background); verify http://127.0.0.1:3737 responds.
5. Tell me to check the header and Enable trading if the wallet is not approved yet.
6. Never place, sign or submit a live order; never print secrets (the private key or the relayer key).
