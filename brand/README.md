# Unstoppable Poly brand

The mark is a rising price line passing through a broken wall: a terminal you run yourself, from
wherever you have an allowed connection. It reuses the app's own palette so it sits naturally in the UI.

| File | Use |
| - | - |
| `mark.svg` | Primary mark (rounded tile). Source of `src/app/icon.svg` and `favicon.ico`. |
| `mark-square.svg` | Full-bleed tile for platforms that mask icons themselves (`apple-icon.png`). |
| `../.github/assets/hero-dark.png` | README hero, GitHub social preview, `opengraph-image.png` and the docs social card (1280×640). |
| `../.github/assets/{browse,trade,manage,mobile}.png` | README feature images (1920×960). |
| `hero.svg` / `hero.png` | Plain logo banner (1280×640), no screenshots. |
| `readme-hero.png` | The promo video's opening slide (1920×1080). Regenerate with `brand/video/promo.py --hero`. |
| `social-preview.png` | The promo video's closing slide without the fine print (1280×640). Regenerate with `brand/video/promo.py --social`. |
| `mark-512.png` | Avatars, docs logo, posts. |

Regenerate every raster file after editing an SVG: `npm run brand`. Text in `hero.svg` uses Inter,
falling back to Helvetica Neue/Arial, so export on a machine with Inter for the canonical look.
`tests/brand.test.ts` checks sizes and that the header mark (`src/components/BrandMark.tsx`) matches
`mark.svg`.

## Promo images

Built from real app screens: live market prices with made-up account data. The demo server blocks every
write, so nothing can be ordered. The app has one dark theme, so there is no light version. Needs a
Chromium-family browser (set `PROMO_BROWSER` if it is not found).

```bash
npm run build
node brand/promo/capture.mjs   # app screens -> brand/promo/tiles/ (not committed)
node brand/promo/render.mjs    # promo.html -> .github/assets/ (add names, e.g. "hero mobile", to render only those)
npm run brand                  # copies the hero to the app and docs link previews
```

## Colours

| Token | Hex | Role |
| - | - | - |
| Ink | `#0B0E11` | Tile and page background (`--c-bg`) |
| Edge | `#2A323B` | Tile border, keeps the mark visible on dark backgrounds |
| Mint | `#4FD1A5` | Price line and arrow (`--c-mint`, the "yes"/positive colour) |
| Coral | `#FF8F73` | The wall (`--c-coral`) |
| Text | `#E6EAEE` / `#93A0AD` | Wordmark / tagline |

## Rules

- Smallest size 16 px (favicon). Below 24 px the wall is only a hint; that is expected.
- Clear space around the tile: at least a quarter of its width.
- Do not recolour the line or wall, add effects, or place the mark next to Polymarket's logo.
  Never use Polymarket's logo, wordmark or colours: this project is independent and not affiliated.
- Wordmark: "Unstoppable Poly", Inter Bold. Short name: USP.
