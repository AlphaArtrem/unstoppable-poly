"use client";

import type { MarketDTO } from "@/lib/market";
import { cents } from "./fmt";
import styles from "./trade-bar.module.css";

/** Touch layout only: always-visible Buy buttons that open the ticket sheet. Never places anything itself. */
export function TradeBar({ market, onBuy }: { market: MarketDTO; onBuy: (outcomeIndex: number) => void }) {
  return (
    <div className={styles.bar} data-trade-bar="" role="group" aria-label="Trade">
      {market.outcomes.map((o, i) => (
        <button key={o.assetId} type="button" className={styles.buy} data-tone={i === 0 ? "yes" : "no"} onClick={() => onBuy(i)}>
          <span className={styles.label}>Buy {o.label}</span> <span className="num">{cents(o.price)}</span>
        </button>
      ))}
    </div>
  );
}
