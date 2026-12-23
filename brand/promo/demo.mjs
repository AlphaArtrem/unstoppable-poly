// Demo server for promo captures: the production build behind a loopback proxy that serves made-up
// account data. Market data is live and public. The proxy answers every write itself, so no order or
// other non-GET request ever reaches the app server, and the key is random and thrown away.
import http from "node:http";
import { spawn } from "node:child_process";
import { randomBytes } from "node:crypto";

const ROOT = new URL("../../", import.meta.url).pathname;
const WALLET = "0x7E57000000000000000000000000000000de3a01";
const SIGNER = "0x51617E0000000000000000000000000000DE3a02";
const hex = (n) => "0x" + n.toString(16).padStart(64, "0");
const fixed = (n, d = 2) => n.toFixed(d);

// Neutral subjects only; positions are sized here and priced from the live market.
const HOLDINGS = [
  { slug: "what-price-will-bitcoin-hit-in-december-2026", shares: 420, paid: 0.82 },
  { slug: "nba-2027-champion", shares: 650, paid: 0.9 },
  { slug: "gta-vi-on-pc-in-what-month-20261021185317733", shares: 300, paid: 1.12 },
  { slug: "will-satoshi-move-any-bitcoin-in-2026", shares: 210, paid: 0.94 },
  { slug: "how-many-gta-vi-units-sold-reported-before-2027", shares: 540, paid: 0.88 },
];

function getJson(port, path) {
  return new Promise((resolve, reject) => {
    http.get({ host: "127.0.0.1", port, path, headers: { host: `localhost:${port}` } }, (r) => {
      let body = "";
      r.on("data", (d) => (body += d));
      r.on("end", () => { try { resolve(JSON.parse(body)); } catch (e) { reject(new Error(`${path}: ${e.message}`)); } });
    }).on("error", reject);
  });
}

/** One open, mid-priced outcome per holding, so the cards show prices worth reading. */
async function pickMarkets(port) {
  const picked = [];
  for (const h of HOLDINGS) {
    const event = await getJson(port, `/api/lookup?q=${h.slug}`);
    const open = (event.markets ?? []).filter((m) => m.acceptingOrders && m.outcomes?.length);
    const price = (m) => Number(m.outcomes[0].price ?? 0);
    const m = open.sort((a, b) => Math.abs(price(a) - 0.4) - Math.abs(price(b) - 0.4))[0];
    if (!m) throw new Error(`demo: no open market for ${h.slug}`);
    picked.push({ ...h, now: price(m), avg: Math.min(0.97, price(m) * h.paid), assetId: m.outcomes[0].assetId,
      conditionId: m.conditionId, outcome: m.outcomes[0].label, title: m.question });
  }
  return picked;
}

function accountRoutes(s) {
  const value = s.reduce((sum, x) => sum + x.shares * x.now, 0);
  const pnl = s.reduce((sum, x) => sum + x.shares * (x.now - x.avg), 0);
  const base = (x) => ({ assetId: x.assetId, conditionId: x.conditionId, eventSlug: x.slug, outcome: x.outcome });
  const spec = (x, rest) => ({ now: fixed(x.now, 3), assetId: x.assetId, conditionId: x.conditionId, eventSlug: x.slug, label: `${x.title} · ${x.outcome}`.slice(0, 120), ...rest });
  const rule = (id, { now, ...sp }, slicesDone = 0) => ({ id, spec: sp, status: "armed", error: null, createdAt: Date.now() - 9e6, updatedAt: Date.now() - 1e6,
    slicesDone, nextAt: sp.kind === "TWAP" ? Date.now() + 9e4 : null, lastPrice: now, executions: [] });
  const around = (x, k) => fixed(Math.min(0.97, Math.max(0.02, x.now * k)));
  return {
    "/api/wallet/session": { mode: "key", connected: true, signer: SIGNER, wallet: WALLET, walletType: "POLY_PROXY", source: "env", gasless: true, relayerMismatch: false, polBalance: null, automationAvailable: true },
    "/api/account": { signer: SIGNER, wallet: WALLET, walletType: "POLY_PROXY", balance: "1284.50", portfolioValue: fixed(value), pnl: fixed(pnl) },
    "/api/approvals": { approved: true, missing: 0, path: "gasless", txCount: 0, polBalance: null },
    "/api/positions": { nextCursor: null, items: s.map((x) => ({ ...base(x), title: x.title, size: String(x.shares), avgPrice: fixed(x.avg, 3), currentPrice: fixed(x.now, 3),
      currentValue: fixed(x.shares * x.now), pnl: fixed(x.shares * (x.now - x.avg)), percentPnl: fixed((x.now / x.avg - 1) * 100, 1), redeemable: false })) },
    "/api/orders": { nextCursor: null, items: s.slice(0, 3).map((x, i) => ({ ...base(x), id: hex(900 + i), side: i % 2 ? "SELL" : "BUY", price: around(x, i % 2 ? 1.2 : 0.9),
      originalSize: ["120", "55", "80"][i], sizeMatched: ["0", "12", "20"][i], createdAt: new Date(Date.now() - i * 7.2e6).toISOString(), status: "LIVE", expiresAt: null, question: x.title })) },
    "/api/automation": { paused: false, pausedReason: null, rules: [
      rule("r1", spec(s[0], { kind: "TPSL", size: "420", takeProfit: around(s[0], 1.4), stopLoss: around(s[0], 0.6) })),
      rule("r2", spec(s[1], { kind: "TWAP", side: "BUY", total: "50.00", slices: 10, intervalSec: 600, priceLimit: around(s[1], 1.1) }), 3),
      rule("r3", spec(s[4], { kind: "TPSL", size: "540", takeProfit: around(s[4], 1.5), stopLoss: null })),
    ] },
  };
}

/** Starts app and proxy. Returns { origin, markets, stop }. */
export async function startDemo(port = 3790) {
  const up = port + 1;
  const env = { ...process.env, POLYMARKET_PRIVATE_KEY: "0x" + randomBytes(32).toString("hex"), POLYMARKET_WALLET_ADDRESS: "",
    POLYMARKET_RELAYER_API_KEY: "", POLYMARKET_RELAYER_API_KEY_ADDRESS: "", AUTOMATION_ENABLED: "false", MAX_ORDER_USDC: "25" };
  const child = spawn(`${ROOT}node_modules/.bin/next`, ["start", "-H", "127.0.0.1", "-p", String(up)], { cwd: ROOT, env, stdio: ["ignore", "ignore", "inherit"] });
  for (let i = 0; ; i++) {
    try { await getJson(up, "/api/categories"); break; }
    catch (e) { if (i > 60) { child.kill(); throw e; } await new Promise((r) => setTimeout(r, 500)); }
  }
  const markets = await pickMarkets(up);
  const routes = accountRoutes(markets);
  const server = http.createServer((req, res) => {
    const { pathname } = new URL(req.url, "http://localhost");
    const send = (code, body) => { res.writeHead(code, { "content-type": "application/json", "cache-control": "no-store" }); res.end(JSON.stringify(body)); };
    if (req.method !== "GET") { req.resume(); return send(403, { error: { code: "DEMO_BLOCKED", message: "Demo: writes are blocked" } }); }
    if (routes[pathname]) return send(200, routes[pathname]);
    const fwd = http.get({ host: "127.0.0.1", port: up, path: req.url, headers: { ...req.headers, host: `localhost:${up}` } }, (r) => { res.writeHead(r.statusCode, r.headers); r.pipe(res); });
    fwd.on("error", (e) => { console.error("[demo]", e.message); if (!res.headersSent) res.writeHead(502); res.end(); });
    res.on("close", () => fwd.destroy());
  });
  await new Promise((r) => server.listen(port, "127.0.0.1", r));
  return { origin: `http://localhost:${port}`, markets, stop() { server.closeAllConnections(); server.close(); child.kill(); } };
}
