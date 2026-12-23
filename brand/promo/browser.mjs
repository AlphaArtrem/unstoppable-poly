// Minimal DevTools client: drives an installed Chromium-family browser headless, in a throwaway
// profile, with Node's own WebSocket. Set PROMO_BROWSER to choose the binary.
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";

const CANDIDATES = [process.env.PROMO_BROWSER, "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
  "/Applications/Brave Browser.app/Contents/MacOS/Brave Browser", "/usr/bin/google-chrome", "/usr/bin/chromium"];
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export async function openBrowser() {
  const bin = CANDIDATES.find((p) => p && existsSync(p));
  if (!bin) throw new Error("No Chromium-family browser found; set PROMO_BROWSER");
  const profile = await mkdtemp(join(tmpdir(), "usp-promo-"));
  const child = spawn(bin, ["--headless=new", "--remote-debugging-port=0", `--user-data-dir=${profile}`, "--no-first-run",
    "--hide-scrollbars", "--allow-file-access-from-files", "--force-color-profile=srgb", "about:blank"], { stdio: "ignore" });
  let port;
  for (let i = 0; !port; i++) {
    try { port = (await readFile(join(profile, "DevToolsActivePort"), "utf8")).split("\n")[0]; }
    catch (e) { if (i > 60) { child.kill(); throw e; } await sleep(250); }
  }
  const target = (await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()).find((t) => t.type === "page");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject; });
  let id = 0;
  const waiting = new Map();
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (!waiting.has(d.id)) return;
    const [resolve, reject] = waiting.get(d.id);
    waiting.delete(d.id);
    if (d.error) reject(new Error(d.error.message)); else resolve(d.result);
  };
  const send = (method, params = {}) => new Promise((resolve, reject) => { waiting.set(++id, [resolve, reject]); ws.send(JSON.stringify({ id, method, params })); });
  await send("Page.enable");

  const page = {
    viewport: (width, height, scale = 2, mobile = false) => send("Emulation.setDeviceMetricsOverride", { width, height, deviceScaleFactor: scale, mobile }),
    async go(url, wait = 5000) { await send("Page.navigate", { url }); await sleep(wait); },
    /** Runs an async function body in the page and returns its JSON value. */
    async run(body) {
      const r = await send("Runtime.evaluate", { expression: `(async()=>{${body}})()`, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? "page script failed");
      return r.result.value;
    },
    /** Waits until a page expression is truthy; throws after `seconds`. */
    async until(what, js, seconds = 25) {
      const ok = await page.run(`for (let i=0;i<${seconds * 4};i++) { if (${js}) return true; await new Promise(r=>setTimeout(r,250)); } return false`);
      if (!ok) throw new Error(`timed out waiting for ${what}`);
    },
    /** Saves the viewport, or one element (`selector`, padded, optionally cropped to maxHeight). */
    async shot(file, selector, { maxHeight = Infinity } = {}) {
      // Thumbnails near the viewport must be fully decoded, or they are captured half drawn.
      await page.run(`const near=[...document.images].filter(i=>i.getBoundingClientRect().top<innerHeight*1.5); await Promise.race([Promise.all(near.map(i=>i.decode().catch(()=>{}))), new Promise(r=>setTimeout(r,8000))])`);
      const failed = await page.run(`return /request failed|did not answer|could not reach/i.exec(document.body.innerText)?.[0] ?? null`);
      if (failed) throw new Error(`${file}: the page shows "${failed}"; run the capture again`);
      let clip;
      if (selector) {
        const box = await page.run(`const e=document.querySelector(${JSON.stringify(selector)}); if(!e) return null; const b=e.getBoundingClientRect(); return {x:b.x+scrollX,y:b.y+scrollY,width:b.width,height:b.height}`);
        if (!box) throw new Error(`${file}: nothing matches ${selector}`);
        clip = { ...box, height: Math.min(box.height, maxHeight), scale: 1 };
      }
      const { data } = await send("Page.captureScreenshot", { format: "png", captureBeyondViewport: Boolean(selector), ...(clip ? { clip } : {}) });
      await writeFile(file, Buffer.from(data, "base64"));
    },
    async close() { ws.close(); child.kill(); await sleep(500); await rm(profile, { recursive: true, force: true, maxRetries: 5 }); },
  };
  return page;
}
