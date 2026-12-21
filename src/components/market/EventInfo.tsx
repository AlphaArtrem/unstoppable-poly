"use client";

import Link from "next/link";
import { useState, type ReactNode } from "react";
import type { CommentDTO, CommentsPage, EventExtra, HolderGroup } from "@/lib/discover-types";
import type { MarketDTO } from "@/lib/market";
import { Tile } from "../browse/EventGridCard";
import { gridRows, rowView } from "../browse/helpers";
import { shortDate, usd } from "./fmt";
import { ago } from "./time";
import { useFetchJson } from "./useFetchJson";
import styles from "./info.module.css";

type TabKey = "rules" | "comments" | "holders" | "related";

const LINK = /(https?:\/\/[^\s<>"')]+)/g;

/** Plain text with bare http(s) URLs turned into safe external links. Never injects HTML. */
function linkify(text: string): ReactNode[] {
  return text.split(LINK).map((part, i) =>
    i % 2 === 1 ? (
      <a key={i} href={part} target="_blank" rel="noopener noreferrer">{part}</a>
    ) : (
      part
    ),
  );
}

function Rules({ extra }: { extra: EventExtra | null }) {
  const [open, setOpen] = useState(false);
  if (!extra) return <p className="muted">Loading rules…</p>;
  const text = extra.description?.trim() ?? "";
  const long = text.length > 520;
  return (
    <div className={styles.rules}>
      {text ? (
        <p className={styles.desc}>
          {linkify(long && !open ? `${text.slice(0, 520)}…` : text)}
          {long ? (
            <button type="button" className={styles.more} onClick={() => setOpen((o) => !o)}>{open ? "Show less" : "Show more"}</button>
          ) : null}
        </p>
      ) : (
        <p className="muted">No rules text published for this market.</p>
      )}
      <dl className={styles.facts}>
        <div><dt>Market opened</dt><dd>{shortDate(extra.startDate)}</dd></div>
        <div><dt>Ends</dt><dd>{shortDate(extra.endDate)}</dd></div>
        <div><dt>Total volume</dt><dd className="num">{usd(extra.volume)}</dd></div>
        <div><dt>24h volume</dt><dd className="num">{usd(extra.volume24h)}</dd></div>
        <div><dt>Liquidity</dt><dd className="num">{usd(extra.liquidity)}</dd></div>
        <div><dt>Open interest</dt><dd className="num">{usd(extra.openInterest)}</dd></div>
        <div>
          <dt>Resolution source</dt>
          <dd>{extra.resolutionSource && /^https?:\/\//i.test(extra.resolutionSource) ? <a href={extra.resolutionSource} target="_blank" rel="noopener noreferrer">{extra.resolutionSource}</a> : (extra.resolutionSource ?? "-")}</dd>
        </div>
      </dl>
    </div>
  );
}

function CommentRow({ c, now }: { c: CommentDTO; now: number }) {
  return (
    <div className={styles.comment}>
      <span className={styles.avatar} aria-hidden="true">
        {c.avatar ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote profile image, no loader configured
          <img src={c.avatar} alt="" width={32} height={32} referrerPolicy="no-referrer" />
        ) : (
          c.name.slice(0, 1).toUpperCase()
        )}
      </span>
      <div>
        <div className={styles.who}><strong>{c.name}</strong><span className="muted">{ago(c.createdAt, now)}</span></div>
        <p className={styles.body}>{c.body}</p>
        {c.likes > 0 ? <span className={`muted ${styles.likes}`}>♥ {c.likes}</span> : null}
      </div>
    </div>
  );
}

function Comments({ extra }: { extra: EventExtra | null }) {
  const seriesId = extra?.series?.id;
  const base = extra ? `/api/comments?eventId=${extra.eventId}${seriesId ? `&seriesId=${seriesId}` : ""}` : null;
  const first = useFetchJson<CommentsPage>(base);
  const [more, setMore] = useState<{ items: CommentDTO[]; next: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  // A parent pulled in early with its reply can show up again as a top-level row on a later page.
  const items = [...(first.data?.items ?? []), ...(more?.items ?? [])].filter((c, i, all) => all.findIndex((x) => x.id === c.id) === i);
  const next = more ? more.next : (first.data?.nextCursor ?? null);
  const [now] = useState(() => Date.now());

  async function loadMore() {
    if (!base || !next || busy) return;
    setBusy(true);
    setMoreError(null);
    try {
      const res = await fetch(`${base}&cursor=${encodeURIComponent(next)}`, { cache: "no-store" });
      const body = (await res.json()) as CommentsPage;
      if (!res.ok) throw new Error("Could not load more comments");
      setMore((m) => ({ items: [...(m?.items ?? []), ...body.items], next: body.nextCursor }));
    } catch (e) {
      setMoreError(e instanceof Error ? e.message : "Could not load more comments");
    } finally {
      setBusy(false);
    }
  }

  if (first.loading || !extra) return <p className="muted">Loading comments…</p>;
  if (first.error) return <p className={styles.err} role="alert">{first.error}</p>;
  if (items.length === 0) return <p className="muted">No comments yet.</p>;
  return (
    <div>
      <ul className={styles.comments}>
        {items.map((c) => (
          <li key={c.id}>
            <CommentRow c={c} now={now} />
            {c.replies.length > 0 ? (
              <ul className={styles.replies} aria-label={`Replies to ${c.name}`}>
                {c.replies.map((r) => (
                  <li key={r.id}><CommentRow c={r} now={now} /></li>
                ))}
              </ul>
            ) : null}
          </li>
        ))}
      </ul>
      {moreError ? <p className={styles.err} role="alert">{moreError}</p> : null}
      {next ? <button type="button" className="btn" disabled={busy} onClick={loadMore}>{busy ? "Loading…" : "Load more"}</button> : null}
    </div>
  );
}

function Holders({ market }: { market: MarketDTO | null }) {
  const id = market?.conditionId ?? null;
  const res = useFetchJson<HolderGroup[]>(id ? `/api/holders?conditionId=${id}` : null);
  if (!market) return <p className="muted">Select an outcome to see its top holders.</p>;
  if (res.loading) return <p className="muted">Loading holders…</p>;
  if (res.error) return <p className={styles.err} role="alert">{res.error}</p>;
  const groups = res.data ?? [];
  if (groups.every((g) => g.holders.length === 0)) return <p className="muted">No holders yet.</p>;
  return (
    <div className={styles.holders}>
      {groups.map((g) => (
        <section key={g.outcomeIndex} aria-label={market.outcomes[g.outcomeIndex]?.label ?? `Outcome ${g.outcomeIndex + 1}`}>
          <h4 className="lbl">{market.outcomes[g.outcomeIndex]?.label ?? `Outcome ${g.outcomeIndex + 1}`} holders</h4>
          <ol>
            {g.holders.map((h) => (
              <li key={h.wallet}>
                <a href={`https://polymarket.com/profile/${h.wallet}`} target="_blank" rel="noopener noreferrer">{h.name}</a>
                <span className="num">{Number(h.amount).toLocaleString("en-US", { maximumFractionDigits: 0 })}</span>
              </li>
            ))}
          </ol>
        </section>
      ))}
    </div>
  );
}

function Related({ extra }: { extra: EventExtra | null }) {
  if (!extra) return <p className="muted">Loading…</p>;
  if (extra.related.length === 0) return <p className="muted">No related markets found.</p>;
  return (
    <ul className={styles.related}>
      {extra.related.map((card) => {
        const v = rowView(card);
        const top = gridRows(card)[0];
        return (
          <li key={card.id}>
            <Tile title={v.title} image={v.image} size={34} />
            <Link href={v.href}>{v.title}</Link>
            <span className={`num ${styles.pct}`}>{top?.pct ?? "-"}</span>
          </li>
        );
      })}
    </ul>
  );
}

/** Rules, comments, top holders and related markets for the event; the website's lower tabs. */
export function EventInfo({ extra, market }: { extra: EventExtra | null; market: MarketDTO | null }) {
  const [tab, setTab] = useState<TabKey>("rules");
  const tabs: [TabKey, string][] = [["rules", "Rules"], ["comments", "Comments"], ["holders", "Top holders"], ["related", "Related"]];
  return (
    <section className={`card ${styles.panel}`} aria-label="Market details">
      <div className={styles.tabs} role="tablist">
        {tabs.map(([key, label]) => (
          <button key={key} type="button" role="tab" aria-selected={tab === key} className={styles.tab} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      <div className={styles.pane} role="tabpanel">
        {tab === "rules" ? <Rules extra={extra} /> : null}
        {tab === "comments" ? <Comments key={extra?.eventId ?? "x"} extra={extra} /> : null}
        {tab === "holders" ? <Holders key={market?.id ?? "none"} market={market} /> : null}
        {tab === "related" ? <Related extra={extra} /> : null}
      </div>
    </section>
  );
}
