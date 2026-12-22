Check whether this machine can trade on Polymarket's API right now.
1. Run `curl -s https://polymarket.com/api/geoblock` and report country, region, blocked.
2. Compare with Polymarket's restricted list (external facts F1-F3 and F48 at
   https://alphaartrem.github.io/unstoppable-poly/contributing/external-facts and
   https://docs.polymarket.com/developers/CLOB/geoblock).
3. Tell me which case I am in: API-open (works out of the box; frontend-only countries like
   IE/JP/NL/KR are API-open), close-only on the API (Sell works, Buy needs an allowed egress),
   or blocked (needs an allowed egress).
4. If I need an allowed egress, recommend the cheapest option for me between: a system VPN, a
   local HTTP proxy with Node's env proxy (`NODE_USE_ENV_PROXY=1`, `HTTPS_PROXY=http://127.0.0.1:<port>`),
   or a VPS in an allowed region (Oracle Always Free ARM, Vultr $3.50 IPv4, AWS Lightsail $5 in
   eu-west-1). Ask me which I prefer. Do not change app code or re-add jurisdiction gating.
5. Never place, sign or submit a live order; never print secrets.
