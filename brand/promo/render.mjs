// Renders promo.html to .github/assets/ (hero-dark.png, mobile.png, browse.png, ...). Needs the tiles from capture.mjs.
// The hero is exactly 1280x640 (GitHub's social preview size); the README images are 1920x960.
import { mkdir } from "node:fs/promises";
import { openBrowser } from "./browser.mjs";

const OUT = new URL("../../.github/assets/", import.meta.url).pathname;
await mkdir(OUT, { recursive: true });
const page = await openBrowser();
try {
  for (const name of ["hero", "mobile", "browse", "trade", "manage"]) {
    await page.viewport(1280, 640, name === "hero" ? 1 : 1.5);
    await page.go(new URL(`./promo.html?image=${name}`, import.meta.url).href, 300);
    const broken = await page.run(`await Promise.all([...document.images].map(i=>i.decode().catch(()=>{}))); return [...document.images].filter(i=>!i.naturalWidth).map(i=>i.src)`);
    if (broken.length) throw new Error(`${name}: missing tiles ${broken.join(", ")}; run capture.mjs`);
    await page.shot(`${OUT}${name === "hero" ? "hero-dark" : name}.png`);
  }
  console.log("images written to", OUT);
} finally {
  await page.close();
}
