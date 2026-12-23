# Unstoppable Poly brand

The mark is a rising price line passing through a broken wall: a terminal you run yourself, from
wherever you have an allowed connection. It reuses the app's own palette so it sits naturally in the UI.

| File | Use |
| - | - |
| `mark.svg` | Primary mark (rounded tile). Source of `src/app/icon.svg` and `favicon.ico`. |
| `mark-square.svg` | Full-bleed tile for platforms that mask icons themselves (`apple-icon.png`). |
| `hero.svg` / `hero.png` | GitHub social preview, `opengraph-image.png` (1280×640). |
| `readme-hero.png` | README banner: the promo video's opening slide (1920×1080). Regenerate with `brand/video/promo.py --hero`. |
| `social-preview.png` | The promo video's closing slide without the fine print (1280×640), for GitHub's social preview setting. Regenerate with `brand/video/promo.py --social`. |
| `mark-512.png` | Avatars, docs logo, posts. |

Regenerate every raster file after editing an SVG: `npm run brand`. Text in `hero.svg` uses Inter,
falling back to Helvetica Neue/Arial, so export on a machine with Inter for the canonical look.
`tests/brand.test.ts` checks sizes and that the header mark (`src/components/BrandMark.tsx`) matches
`mark.svg`.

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
