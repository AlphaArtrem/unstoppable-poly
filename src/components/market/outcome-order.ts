import type { MarketDTO } from "@/lib/market";

export type Direction = "up" | "down";

/** Polymarket price-target events title markets "↑ 1,600" (reach) and "↓ 1,600" (dip). */
export function directionOf(title: string): Direction | null {
  const first = title.trimStart()[0];
  return first === "↑" ? "up" : first === "↓" ? "down" : null;
}

const strike = (title: string): number => {
  const n = Number(title.replace(/[^0-9.]/g, ""));
  return Number.isFinite(n) ? n : 0;
};

/**
 * Display order: when the event has ↑/↓ markets, all ↑ first then all ↓, each by strike descending
 * (one continuous price ladder, like polymarket.com). Otherwise by Yes price descending.
 */
export function orderOutcomes(markets: MarketDTO[], byPrice: (m: MarketDTO) => number): MarketDTO[] {
  const dirs = markets.map((m) => directionOf(m.title));
  const directional = dirs.some((d) => d !== null);
  const rank = (m: MarketDTO) => (directionOf(m.title) === "up" ? 0 : directionOf(m.title) === "down" ? 1 : 2);
  return [...markets].sort((a, b) =>
    directional ? rank(a) - rank(b) || strike(b.title) - strike(a.title) : byPrice(b) - byPrice(a),
  );
}
