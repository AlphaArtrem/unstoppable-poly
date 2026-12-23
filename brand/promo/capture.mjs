// Captures real app screens and cards into brand/promo/tiles/. Run after `npm run build`:
//   node brand/promo/capture.mjs            # then: node brand/promo/render.mjs
import { mkdir } from "node:fs/promises";
import { openBrowser, sleep } from "./browser.mjs";
import { startDemo } from "./demo.mjs";

const OUT = new URL("./tiles/", import.meta.url).pathname;
const BTC = "/market/what-price-will-bitcoin-hit-in-december-2026";

// The spread arrives with the first live book update, after the rest of the header.
const LIVE = `/Spread\\s*[\\d.]+¢/i.test(document.querySelector("main")?.innerText ?? "")`;

function helpers(page) {
  const click = (re, scope = "main") => page.run(`const b=[...document.querySelectorAll(${JSON.stringify(scope)}+" button")].find(b=>${re}.test(b.textContent.trim())); if(!b) throw new Error("no button ${re}"); b.click(); await new Promise(r=>setTimeout(r,900));`);
  const tag = (js, name) => page.run(`const e=${js}; if(!e) throw new Error("no ${name}"); e.setAttribute("data-shot","${name}")`);
  return { click, tag };
}

/** Alerts and watchlist live in the browser, so each browser profile seeds its own. */
async function seedBrowser(page, demo) {
  await page.viewport(1280, 900);
  await page.go(demo.origin);
  await page.run(`const m=${JSON.stringify(demo.markets)}; const now=Date.now();
    localStorage.setItem("pmterm.alerts.v1", JSON.stringify({version:1, alerts:m.slice(0,4).map((x,i)=>({id:"a"+i, assetId:x.assetId, label:x.title+" · "+x.outcome, eventSlug:x.slug, direction:i%2?"below":"above", threshold:(i%2?x.now*0.7:Math.min(0.95,x.now*1.3)).toFixed(2), createdAt:now-i*36e5, firedAt:null}))}));
    localStorage.setItem("pmterm.watchlist.v1", JSON.stringify({version:1, items:m.slice(0,4).map((x,i)=>({kind:"outcome", id:"o:"+x.assetId, assetId:x.assetId, label:x.outcome, eventSlug:x.slug, eventTitle:x.title, priceAtAdd:x.avg.toFixed(3), addedAt:now-i*36e5}))}));`);

}

async function browse(page, demo) {
  for (const [name, q] of [["card-btc", "bitcoin"], ["card-nba", "nba champion"], ["card-gta", "gta vi"], ["card-eth", "ethereum price"], ["card-ucl", "champions league 2027 champion"]]) {
    await page.go(`${demo.origin}/?q=${encodeURIComponent(q)}`, 1500);
    await page.until(name, `document.querySelector('[data-slot="browse-card"]')`);
    await page.shot(`${OUT}${name}.png`, '[data-slot="browse-card"]');
  }
  await page.go(`${demo.origin}/?tag=crypto`, 3000);
  await page.until("featured chart", `document.querySelector('[data-slot="browse-featured"] svg[role="img"]')`);
  await sleep(1500);
  await page.shot(`${OUT}desk-home.png`);
  await page.shot(`${OUT}featured.png`, '[data-slot="browse-featured"]');
  await page.shot(`${OUT}watchlist.png`, 'aside[aria-label="Sidebar"] > *');

  await page.run(`const i=document.querySelector("header input"); i.focus(); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype,"value").set.call(i,"bitcoin"); i.dispatchEvent(new Event("input",{bubbles:true})); await new Promise(r=>setTimeout(r,2500))`);
  await page.shot(`${OUT}search.png`, 'header [role="listbox"]', { maxHeight: 206 });
}

async function market(page, demo) {
  const { click, tag } = helpers(page);
  await page.go(demo.origin + BTC, 8000);
  await page.until("live prices", LIVE);
  await click(/^\+\$10$/); await sleep(1500);
  await page.shot(`${OUT}desk-market.png`);
  await page.shot(`${OUT}chart.png`, 'section[aria-label$="price history"]');
  await tag(`[...document.querySelectorAll("main .card")].filter(c=>/^order book/i.test(c.textContent.trim())).at(-1)`, "book");
  await page.shot(`${OUT}book.png`, '[data-shot="book"]');
  await tag(`document.querySelector('[data-slot="trade-ticket"] .card')`, "ticket");
  await page.shot(`${OUT}ticket.png`, '[data-shot="ticket"]', { maxHeight: 480 });
  await click(/^Pro$/); await click(/^TWAP$/);
  await page.shot(`${OUT}ticket-twap.png`, '[data-shot="ticket"]', { maxHeight: 590 });
  await click(/^All outcomes$/); await sleep(2500);
  await tag(`[...document.querySelectorAll("main button")].find(b=>b.textContent.trim()==="1D").closest(".card")`, "multi");
  await page.shot(`${OUT}chart-multi.png`, '[data-shot="multi"]');
}

async function account(page, demo) {
  const { click, tag } = helpers(page);
  await page.go(`${demo.origin}/portfolio`, 5000);
  await page.shot(`${OUT}desk-portfolio.png`);
  await page.viewport(1100, 900);
  await sleep(500);
  await page.shot(`${OUT}positions.png`, 'section[aria-label="Account detail"]');
  await click(/^Open orders$/);
  await page.shot(`${OUT}orders.png`, 'section[aria-label="Account detail"]');
  await page.viewport(1280, 900);
  await sleep(500);
  await tag(`[...document.querySelectorAll("main .card")].find(c=>/^pnl/i.test(c.textContent.trim()))`, "pnl");
  await page.shot(`${OUT}pnl.png`, '[data-shot="pnl"]');
  await page.viewport(1500, 900);
  await page.go(`${demo.origin}/automation`, 4000);
  await page.shot(`${OUT}desk-automation.png`);
  await page.shot(`${OUT}rules.png`, 'section[aria-label="Rules"]');
  await page.viewport(960, 900);
  await page.go(`${demo.origin}/alerts`, 5000);
  await page.shot(`${OUT}desk-alerts.png`);
  await tag(`[...document.querySelectorAll("main .card")].find(c=>/^your alerts/i.test(c.textContent.trim()))`, "alerts");
  await page.shot(`${OUT}alerts.png`, '[data-shot="alerts"]');

}

async function phone(page, demo) {
  const { click } = helpers(page);
  await page.viewport(390, 844, 2, true);
  await page.go(`${demo.origin}/?tag=crypto`, 3000);
  await page.until("featured chart", `document.querySelector('[data-slot="browse-featured"] svg[role="img"]')`);
  await sleep(1500);
  await page.shot(`${OUT}phone-home.png`);
  await page.go(demo.origin + BTC, 8000);
  await page.until("live prices", LIVE);
  await page.shot(`${OUT}phone-market.png`);
  await page.run(`const e=[...document.querySelectorAll("main button")].find(b=>b.textContent.trim()==="Order book"); scrollTo(0,e.getBoundingClientRect().top+scrollY-80); await new Promise(r=>setTimeout(r,500))`);
  await page.shot(`${OUT}phone-book.png`);
  await click(/^Buy Yes/, "[data-trade-bar]");
  await click(/^\+\$10$/, "[aria-modal]"); await sleep(1500);
  await page.shot(`${OUT}phone-ticket.png`);
  await click(/^Review buy/, "[aria-modal]");
  await page.shot(`${OUT}phone-confirm.png`);
  for (const p of ["portfolio", "automation", "alerts"]) {
    await page.go(`${demo.origin}/${p}`, 5000);
    await page.shot(`${OUT}phone-${p}.png`);
    if (p !== "portfolio") continue;
    await page.run(`scrollTo(0,document.querySelector('section[aria-label="Account detail"]').getBoundingClientRect().top+scrollY-70); await new Promise(r=>setTimeout(r,500))`);
    await page.shot(`${OUT}phone-positions.png`);
  }
}

/** One browser per set, so they all run at the same time. */
async function capture(set, demo) {
  const page = await openBrowser();
  try { await seedBrowser(page, demo); await set(page, demo); } finally { await page.close(); }
}

await mkdir(OUT, { recursive: true });
// The phone set has its own server: two viewers of one market on one server do not both get the
// first order book snapshot, which would leave the spread empty in one of them.
const demos = [];
try {
  demos.push(await startDemo(3790));
  demos.push(await startDemo(3792));
  const [desk, handheld] = demos;
  // Let every set finish (and close its browser) before reporting a failure.
  const sets = await Promise.allSettled([capture(browse, desk), capture(market, desk), capture(account, desk), capture(phone, handheld)]);
  const failed = sets.find((r) => r.status === "rejected");
  if (failed) throw failed.reason;
  console.log("tiles written to", OUT);
} finally {
  demos.forEach((d) => d.stop());
}
