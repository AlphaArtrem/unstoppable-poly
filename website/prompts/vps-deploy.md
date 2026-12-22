Deploy Unstoppable Poly on a fresh Ubuntu 24.04 VPS for me.
Provider/plan: <Oracle Cloud Always Free ARM | Vultr Cloud Compute $3.50 IPv4 | AWS Lightsail $5 | other>.
Region: choose one whose country is API-open for Polymarket (prefer Ireland eu-west-1 / Stockholm /
Amsterdam / Helsinki; avoid US, UK, Germany, France, Italy, Singapore, Australia, Canada, Brazil).
Host: <user@ip or ssh alias>. I will approve SSH/sudo steps.

1. Firewall/security group: inbound ONLY TCP 22 (from my IP if possible). Never open 3737.
2. On the host: create user `usp`, copy my SSH public key to /home/usp/.ssh/authorized_keys
   (dir 700, file 600, owned by usp) so the tunnel works, install nvm + Node 24, clone
   https://github.com/AlphaArtrem/unstoppable-poly.git to /home/usp/app, `npm ci`,
   `npm run build`, `cp .env.example .env.local && chmod 600 .env.local`.
   If RAM is 512 MB, add 1-2 GB swap before building.
3. Signing mode: <wallet mode (recommended, leave POLYMARKET_PRIVATE_KEY blank) | key mode (dedicated
   low-balance key)>. I paste the key into .env.local myself; never paste it into this chat, never ask me for it, never read or print it. I edit /home/usp/app/.env.local over SSH myself. Set MAX_ORDER_USDC=25.
4. Install /etc/systemd/system/usp.service exactly as on https://alphaartrem.github.io/unstoppable-poly/server/vps-deployment
   (User=usp, WorkingDirectory=/home/usp/app, PORT=3737, ExecStart=/bin/bash -lc 'source ~/.nvm/nvm.sh &&
   nvm use 24 >/dev/null && exec npm run start', Restart=on-failure, NoNewPrivileges, PrivateTmp),
   enable and start it.
5. Verify on the host: `npm run doctor` (read-only) shows an API-open country and close-only false
   (or tells me the region is wrong). Check `systemctl status usp`.
6. Give me the tunnel command: `ssh -N -L 3737:127.0.0.1:3737 usp@<host>` and say to open
   http://127.0.0.1:3737. Remind me: in wallet mode the extension signs on my computer; the VPS
   sends orders. Never expose 3737.
7. Never place, sign or submit a live order; never print secrets.
