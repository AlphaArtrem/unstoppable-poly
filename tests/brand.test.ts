import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { MARK_PATHS } from "@/components/BrandMark";
import { APP_NAME, APP_SHORT_NAME } from "@/lib/brand";

const file = (p: string) => readFileSync(new URL(`../${p}`, import.meta.url));

// PNG width/height live in the IHDR chunk at bytes 16..23.
function pngSize(buf: Buffer) {
  expect(buf.subarray(1, 4).toString("ascii")).toBe("PNG");
  return { width: buf.readUInt32BE(16), height: buf.readUInt32BE(20) };
}

describe("brand assets", () => {
  it("names the product", () => {
    expect(APP_NAME).toBe("Unstoppable Poly");
    expect(APP_SHORT_NAME).toBe("USP");
  });

  it("favicon.ico holds 16, 32 and 48 px PNG images", () => {
    const ico = file("src/app/favicon.ico");
    expect(ico.readUInt16LE(2)).toBe(1); // type: icon
    const count = ico.readUInt16LE(4);
    const sizes = Array.from({ length: count }, (_, i) => {
      const entry = 6 + 16 * i;
      const offset = ico.readUInt32LE(entry + 12);
      const length = ico.readUInt32LE(entry + 8);
      return pngSize(ico.subarray(offset, offset + length)).width;
    });
    expect(sizes).toEqual([16, 32, 48]);
  });

  it("raster icons have the sizes platforms expect", () => {
    expect(pngSize(file("src/app/apple-icon.png"))).toEqual({ width: 180, height: 180 });
    expect(pngSize(file("src/app/opengraph-image.png"))).toEqual({ width: 1280, height: 640 });
  });

  it("README images exist and link previews match the hero", () => {
    const hero = file(".github/assets/hero-dark.png");
    expect(pngSize(hero)).toEqual({ width: 1280, height: 640 });
    expect(file("src/app/opengraph-image.png").equals(hero)).toBe(true);
    expect(file("website/static/img/social-card.png").equals(hero)).toBe(true);
    const images = [...file("README.md").toString().matchAll(/\.github\/assets\/[\w-]+\.png/g)].map((m) => m[0]);
    expect(images).toHaveLength(5);
    for (const image of images) expect(pngSize(file(image)).width).toBeGreaterThanOrEqual(1280);
  });

  it("app icon.svg is the brand source and matches the header mark", () => {
    const source = file("brand/mark.svg").toString();
    expect(file("src/app/icon.svg").toString()).toBe(source);
    for (const d of Object.values(MARK_PATHS)) expect(source).toContain(`d="${d}"`);
  });
});
