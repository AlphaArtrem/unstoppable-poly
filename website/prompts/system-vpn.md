Help me run Unstoppable Poly through a system VPN. Ask which VPN/exit I use.
1. Confirm the VPN exit is in an API-open country: `curl -s https://polymarket.com/api/geoblock`
   (expect an allowed country; frontend-only IE/JP/NL/KR are fine because the API is open).
2. Start the app with `npm run start` (or `npm run build && npm run start`) and verify
   http://127.0.0.1:3737. Remind me to keep the VPN connected while the app and automation run.
3. Never place, sign or submit a live order; never print secrets.
