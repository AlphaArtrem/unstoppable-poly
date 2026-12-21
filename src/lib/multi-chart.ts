/** Pure maths for the "All outcomes" chart: several price series on one shared time and price axis. */
import type { PricePoint } from "./live-types";

export type Series = { id: string; label: string; points: readonly PricePoint[] };

const prob = (p: string): number => {
  const n = Number(p);
  return Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0;
};

/** Y axis runs from 0 up to the highest price, rounded up to a quarter (0.25 / 0.5 / 0.75 / 1). */
export function multiDomain(series: readonly Series[]): { t0: number; t1: number; max: number } {
  let t0 = Infinity;
  let t1 = -Infinity;
  let top = 0;
  for (const s of series) {
    for (const pt of s.points) {
      t0 = Math.min(t0, pt.t);
      t1 = Math.max(t1, pt.t);
      top = Math.max(top, prob(pt.p));
    }
  }
  if (!Number.isFinite(t0)) return { t0: 0, t1: 0, max: 1 };
  return { t0, t1, max: Math.min(1, Math.max(0.25, Math.ceil(top * 4) / 4)) };
}

/** SVG path for one series under the shared domain. */
export function multiPath(
  points: readonly PricePoint[],
  dom: { t0: number; t1: number; max: number },
  width: number,
  height: number,
  pad: { top: number; right: number; bottom: number; left: number },
): string {
  const w = Math.max(1, width - pad.left - pad.right);
  const h = Math.max(1, height - pad.top - pad.bottom);
  const span = dom.t1 - dom.t0;
  return points
    .map((pt, i) => {
      const x = pad.left + (span === 0 ? w / 2 : ((pt.t - dom.t0) / span) * w);
      const y = pad.top + (1 - prob(pt.p) / dom.max) * h;
      return `${i === 0 ? "M" : "L"}${x.toFixed(1)} ${y.toFixed(1)}`;
    })
    .join("");
}

/** Gridline values 0..max in quarter steps, as probabilities. */
export function multiTicks(max: number): number[] {
  const out: number[] = [];
  for (let p = 0; p <= max + 1e-9; p += 0.25) out.push(Math.round(p * 100) / 100);
  return out;
}
