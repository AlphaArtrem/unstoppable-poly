import { formatDecimal, parseDecimal } from "./decimal";

/**
 * Portfolio value shown to the user: positions value plus cash, added as exact decimals.
 * Polymarket's /value endpoint returns the value of positions only, so the cash balance is added here.
 * Null when the positions value is unavailable, so the UI shows "—" rather than cash alone.
 */
export function portfolioTotal(positionsValue: string | null, cash: string): string | null {
  if (positionsValue === null) return null;
  const positions = parseDecimal(positionsValue);
  const balance = parseDecimal(cash);
  if (positions === null || balance === null) return null;
  return formatDecimal(positions + balance);
}
