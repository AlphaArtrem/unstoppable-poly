// Regenerates every raster brand asset from the SVG sources in brand/.
// Run: npm run brand. sharp ships with Next.js; text in hero.svg is rendered
// with the fonts installed on this machine (Inter, else Helvetica Neue/Arial),
// so re-export on a machine that has Inter for the canonical look.
import { copyFile, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const root = new URL("../", import.meta.url);
const at = (p) => new URL(p, root);

// Rasterize an SVG to a square PNG of `size` pixels. Density scales the vector
// before resizing so small sizes stay crisp instead of being downsampled blurry.
async function png(svgPath, size) {
  const svg = await readFile(at(svgPath));
  return sharp(svg, { density: Math.max(72, (72 * size) / 64) * 2 }).resize(size, size).png().toBuffer();
}

// ICO container holding PNG images (supported by every current browser).
// Layout: 6-byte header, one 16-byte directory entry per image, then the PNGs.
function ico(images) {
  const header = Buffer.alloc(6);
  header.writeUInt16LE(0, 0); // reserved
  header.writeUInt16LE(1, 2); // type: icon
  header.writeUInt16LE(images.length, 4);
  let offset = 6 + 16 * images.length;
  const entries = images.map(({ size, data }) => {
    const e = Buffer.alloc(16);
    e.writeUInt8(size >= 256 ? 0 : size, 0); // width (0 means 256)
    e.writeUInt8(size >= 256 ? 0 : size, 1); // height
    e.writeUInt16LE(1, 4); // color planes
    e.writeUInt16LE(32, 6); // bits per pixel
    e.writeUInt32LE(data.length, 8);
    e.writeUInt32LE(offset, 12);
    offset += data.length;
    return e;
  });
  return Buffer.concat([header, ...entries, ...images.map((i) => i.data)]);
}

const favicon = ico(await Promise.all([16, 32, 48].map(async (size) => ({ size, data: await png("brand/mark.svg", size) }))));
await writeFile(at("src/app/favicon.ico"), favicon);
await copyFile(at("brand/mark.svg"), at("src/app/icon.svg"));
await writeFile(at("src/app/apple-icon.png"), await png("brand/mark-square.svg", 180));

const hero = await sharp(await readFile(at("brand/hero.svg")), { density: 144 }).resize(1280, 640).png().toBuffer();
await writeFile(at("brand/hero.png"), hero);
// Link previews use the promo collage (brand/promo/), not the plain banner.
for (const card of ["src/app/opengraph-image.png", "website/static/img/social-card.png"]) await copyFile(at(".github/assets/hero-dark.png"), at(card));
await writeFile(at("brand/mark-512.png"), await png("brand/mark.svg", 512));

console.log("brand assets written: favicon.ico, icon.svg, apple-icon.png, opengraph-image.png, docs social-card.png, brand/hero.png, brand/mark-512.png");
