/**
 * Trading mode. The terminal no longer blocks or restricts orders by detected location:
 * BUY and SELL are always offered, and Polymarket's CLOB remains the final authority on
 * whether an order from the current connection is accepted.
 */

export type TradingMode = "OPEN" | "CLOSE-ONLY" | "BLOCKED";

/** App-side jurisdiction gating is disabled, so every connection is treated as OPEN. */
export function tradingMode(
  geoblock: { country?: string; region?: string } | null,
  closedOnly: boolean | null,
): TradingMode {
  void geoblock;
  void closedOnly;
  return "OPEN";
}
