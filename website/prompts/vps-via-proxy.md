My VPS for Unstoppable Poly is in a close-only region (<region>) and I cannot move it.
Route its Polymarket traffic through an HTTP proxy on the same host using Node's env proxy:
1. Set up the proxy/VPN client on the VPS (I will provide the proxy URL or WireGuard config).
2. Add to /etc/systemd/system/usp.service under [Service]:
   Environment=HTTPS_PROXY=http://127.0.0.1:<port>
   Environment=HTTP_PROXY=http://127.0.0.1:<port>
   Environment=NO_PROXY=127.0.0.1,localhost
   Environment=NODE_USE_ENV_PROXY=1
3. `sudo systemctl daemon-reload && sudo systemctl restart usp`.
4. Verify `npm run doctor` inside that environment shows an API-open country and close-only false.
5. Keep the firewall at TCP 22 only and never expose 3737.
6. Never place, sign or submit a live order; never print secrets.
