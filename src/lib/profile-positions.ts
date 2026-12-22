import type { ProfilePosition } from "./discover-types";

/** Open positions worth showing: value above zero (drops resolved or worthless ones), largest current value first. */
export function topPositions(positions: ProfilePosition[]): ProfilePosition[] {
  return positions
    .map((p) => ({ p, v: Number(p.value) }))
    .filter(({ v }) => Number.isFinite(v) && v > 0)
    .sort((a, b) => b.v - a.v)
    .map(({ p }) => p);
}
