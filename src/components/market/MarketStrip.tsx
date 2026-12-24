"use client";

import Link from "next/link";
import type { EventDTO, MarketDTO, OutcomeDTO } from "@/lib/market";
import type { EventExtra } from "@/lib/discover-types";
import { useSyncExternalStore } from "react";
import { AlertButton } from "../alerts/AlertButton";
import { StarButton } from "../watchlist/StarButton";
import { changeText, cents, initials, shortDate, usd } from "./fmt";
import styles from "./market.module.css";
import { useDayChange } from "./useDayChange";
import { useLiveBook } from "./useLiveBook";
import { countdown } from "./time";
import { CATEGORIES } from "@/lib/categories";

type Props = {
  event: EventDTO;
  market: MarketDTO | null;
  outcome: OutcomeDTO | null;
  isNo: boolean;
  /** Series, tags and volume stats; null while loading. */
  extra?: EventExtra | null;
  /** False for single-market events: the name is then plain text, there is nothing to pick. */
  canPick?: boolean;
  /** Opens the outcome list (touch layout) or focuses its filter (desktop). */
  onPickOutcome: () => void;
};

/** Price and 24h move for the selected outcome. */
function Live({ outcome, isNo }: { outcome: OutcomeDTO; isNo: boolean }) {
  const day = useDayChange(outcome.assetId);
  const move = day ? changeText(day.first, day.last) : null;
  return (
    <>
      <div className={styles.priceBlock} aria-label="Selected outcome price">
        <span className={`num ${styles.bigPrice}`}>{cents(outcome.price)}</span>
        {isNo ? <span className={`${styles.sideTag} ${styles.neg}`}>{outcome.label}</span> : null}
        {move ? <span className={`num ${styles.change} ${styles[move.tone]}`} title="Change over the last 24 hours">{move.text}</span> : null}
      </div>
    </>
  );
}

function SpreadStat({ assetId }: { assetId: string }) {
  const { book } = useLiveBook(assetId);
  return (
    <div className={styles.stat}>
      <dt className={styles.statLabel}>Spread</dt>
      <dd className={`num ${styles.statValue}`}>{cents(book?.spread)}</dd>
    </div>
  );
}

/** Days / hrs / mins to the end date, shown only for markets that close within 60 days. */
const subscribeTick = (cb: () => void) => {
  const t = setInterval(cb, 30_000);
  return () => clearInterval(t);
};
/** Rounded to 30 s so the snapshot is stable between ticks; the server snapshot is null (no hydration mismatch). */
const tickNow = () => Math.floor(Date.now() / 30_000) * 30_000;

function Countdown({ endDate }: { endDate: string | null }) {
  const now = useSyncExternalStore(subscribeTick, tickNow, () => null);
  const c = now === null ? null : countdown(endDate, now);
  if (!c || c.days > 60) return null;
  // The touch layout shows only the first letter of the unit ("08d").
  const cell = (v: number, l: string) => (
    <span className={styles.cd}><b className="num">{String(v).padStart(2, "0")}</b><i>{l[0]}<span>{l.slice(1)}</span></i></span>
  );
  return <div className={styles.countdown} aria-label="Time left">{cell(c.days, "Day")}{cell(c.hrs, "Hrs")}{cell(c.mins, "Mins")}</div>;
}

/** Star / Alert / Rules buttons; rendered at the end of the date-tab row. */
export function StripActions({ event, market, outcome }: Pick<Props, "event" | "market" | "outcome">) {
  const label = market && outcome ? `${market.title} · ${outcome.label}` : event.title;
  return (
  <div className={styles.actions}>
      {market && outcome ? (
        <StarButton
          key={`star-${outcome.assetId}`}
          label={label}
          item={{ kind: "outcome", assetId: outcome.assetId, label, eventSlug: event.slug, eventTitle: event.title, priceAtAdd: outcome.price }}
        />
      ) : (
        <StarButton label={event.title} item={{ kind: "event", eventSlug: event.slug, eventTitle: event.title }} />
      )}
      {market && outcome ? (
        <AlertButton key={`alert-${outcome.assetId}`} assetId={outcome.assetId} label={label} eventSlug={event.slug} currentPrice={outcome.price} />
      ) : null}
      <a className={styles.linkBtn} href={`https://polymarket.com/event/${encodeURIComponent(event.slug)}`} target="_blank" rel="noopener noreferrer">
        Rules ↗
      </a>
    </div>
  );
}

export function MarketStrip({ event, market, outcome, isNo, extra = null, canPick = true, onPickOutcome }: Props) {
  // Prefer a top-level category ("Crypto") over a niche tag ("Solana") for the breadcrumb.
  const crumbTag = extra?.tags.find((t) => CATEGORIES.some((c) => c.slug === t.slug)) ?? extra?.tags[0];
  const endDate = market?.endDate ?? event.endDate;
  return (
    <header className={styles.strip} aria-label="Market">
      <div className={styles.identity}>
        {event.image ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote Polymarket CDN image, no next/image config
          <img src={event.image} alt="" className={styles.tile} width={40} height={40} />
        ) : (
          <div className={styles.tile} aria-hidden="true">{initials(event.title)}</div>
        )}
        <div className={styles.names}>
          <h1 className={styles.crumbs}>
            <Link href="/">Markets</Link>
            {crumbTag ? <> / <Link href={`/?tag=${encodeURIComponent(crumbTag.slug)}`}>{crumbTag.label}</Link></> : null}
            <span className={styles.crumbSep}> / </span><span className={styles.eventTitle}>{event.title}</span>
          </h1>
          <button type="button" className={styles.selectedName} data-repeats-title={!canPick && market?.title === event.title ? "true" : undefined} onClick={onPickOutcome} disabled={!canPick} aria-label={canPick ? `Choose outcome, now ${market?.title ?? "none"}` : undefined}>
            {market ? market.title : "Select an outcome"}
            {canPick ? <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#93A0AD" strokeWidth="2.4" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg> : null}
          </button>
        </div>
      </div>
      {market && outcome ? <Live key={outcome.assetId} outcome={outcome} isNo={isNo} /> : null}
      <dl className={styles.stats} aria-label="Market stats">
        <div className={styles.stat}>
          <dt className={styles.statLabel}>Total Vol</dt>
          <dd className={`num ${styles.statValue}`}>{usd(market?.volume ?? event.volume)}</dd>
        </div>
        {outcome ? <SpreadStat assetId={outcome.assetId} /> : null}
        {extra?.volume24h ? (
          <div className={styles.stat}>
            <dt className={styles.statLabel}>24h Vol</dt>
            <dd className={`num ${styles.statValue}`}>{usd(extra.volume24h)}</dd>
          </div>
        ) : null}
        {extra?.liquidity ? (
          <div className={styles.stat}>
            <dt className={styles.statLabel}>Liquidity</dt>
            <dd className={`num ${styles.statValue}`}>{usd(extra.liquidity)}</dd>
          </div>
        ) : null}
        <div className={`${styles.stat} ${styles.endsStat}`}>
          <dt className={styles.statLabel}>Ends</dt>
          <dd className={`num ${styles.statValue}`}>{shortDate(endDate)}</dd>
        </div>
      </dl>
      <div className={styles.timing}>
        <Countdown endDate={endDate} />
        {/* Touch layout only, in place of the Ends stat. */}
        <span className={styles.endsOn}>Ends <span className="num">{shortDate(endDate)}</span></span>
      </div>
    </header>
  );
}
