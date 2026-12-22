Set up Unstoppable Poly for me end-to-end with minimal manual work.
If this repository is not on my computer yet, clone https://github.com/AlphaArtrem/unstoppable-poly.git
and work inside it. Read the docs at https://alphaartrem.github.io/unstoppable-poly/ (start with the
geo-access "Which case are you in?" page) and the repository README first. Then:
1. Check Node 24, run `npm ci`, prepare `.env.local` (`chmod 600`).
2. Ask me: browser wallet or private key? (default browser wallet). If key: use a dedicated
   low-balance wallet. I paste the key into .env.local myself; never paste it into this chat, never ask me for it, never read or print it.
   Check only that POLYMARKET_PRIVATE_KEY is set (e.g. `grep -c '^POLYMARKET_PRIVATE_KEY=0x' .env.local`).
3. Run `curl -s https://polymarket.com/api/geoblock` and tell me whether my country is API-open,
   close-only or blocked. If restricted, ask whether I want a system VPN, a local HTTP proxy
   (NODE_USE_ENV_PROXY=1 + HTTPS_PROXY) or a VPS in an allowed region, and follow the matching
   docs page.
4. Build and start the app, check http://127.0.0.1:3737, run `npm run doctor`.
5. Walk me through Connect wallet / Enable trading and the verification checklist.
6. Never place, sign or submit a live order for me; never print secrets. Report what you
   verified, what you assumed and anything that failed.
