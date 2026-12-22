Configure this repository to run through my local HTTP proxy without a system-wide VPN.
Ask me for the proxy URL (default http://127.0.0.1:7890) and verify it works.
1. Export in the shell (NOT .env.local): HTTPS_PROXY=<proxy>, HTTP_PROXY=<proxy>,
   NO_PROXY=127.0.0.1,localhost, NODE_USE_ENV_PROXY=1.
2. Confirm Node is 24+ and `npm run doctor` reports an API-open geoblock country.
3. Start the app (`npm run start`) in that same shell and verify http://127.0.0.1:3737.
4. If the proxy is SOCKS-only, tell me to use a system VPN or a local HTTP proxy in front of it.
5. Never place, sign or submit a live order; never print secrets.
