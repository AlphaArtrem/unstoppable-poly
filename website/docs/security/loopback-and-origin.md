---
sidebar_position: 2
title: Loopback and Host/Origin checks
---

# Loopback and Host/Origin checks

The server binds to `127.0.0.1` only. A dev server on `0.0.0.0` would let anything on your LAN, or
a web page via DNS rebinding, call the order API and trade with your key.

Middleware rejects requests whose `Host` is not `127.0.0.1:<port>` or `localhost:<port>`, and
rejects mutating requests whose `Origin` is not the same. Wallet sessions use an HttpOnly
SameSite=Strict cookie.

On a VPS, never open port 3737: reach the server through an SSH tunnel
(`ssh -N -L 3737:127.0.0.1:3737 usp@<host>`) and keep the security group at TCP 22 only. The local
port must equal `PORT`, or the Host check answers 403.
