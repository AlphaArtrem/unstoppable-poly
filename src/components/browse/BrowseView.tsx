"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import { BROWSE_SORTS, SEARCH_SORTS, SEARCH_STATUSES, type BrowsePage, type EventCard, type SearchSort, type SearchStatus } from "@/lib/browse-types";
import { CATEGORIES } from "@/lib/categories";
import type { SubTag } from "@/lib/discover-types";
import { browseApiUrl, browseHref, parseBrowseState, type BrowseState } from "./helpers";
import { WatchlistCard } from "../watchlist/WatchlistCard";
import { BookCard } from "./BookCard";
import { EventGridCard } from "./EventGridCard";
import { FeaturedCard } from "./FeaturedCard";
import { ShortcutsCard } from "./ShortcutsCard";
import styles from "./browse.module.css";

const SORT_LABEL = { trending: "Trending", new: "New", ending: "Ending soon", volume: "Top volume", liquidity: "Liquidity" } as const;
const SEARCH_SORT_LABEL: Record<SearchSort, string> = { relevance: "Relevance", volume: "Volume", liquidity: "Liquidity", newest: "Newest", ending: "Ending soon" };
const STATUS_LABEL: Record<SearchStatus, string> = { active: "Open", closed: "Resolved" };

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { cache: "no-store" });
  let body: unknown = null;
  try {
    body = await res.json();
  } catch {
    // Non-JSON body: fall through to the generic message below.
  }
  if (!res.ok) {
    throw new Error((body as { error?: { message?: string } } | null)?.error?.message ?? `Request failed (${res.status})`);
  }
  return body as T;
}

function Skeletons() {
  return (
    <ul className={styles.grid} role="status" aria-label="Loading markets">
      {Array.from({ length: 6 }, (_, i) => (
        <li key={i} className={`card ${styles.skeleton}`} aria-hidden="true" />
      ))}
    </ul>
  );
}

export function BrowseView() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const state = parseBrowseState(params);
  const key = browseHref(state);

  const [subTags, setSubTags] = useState<{ parent: string; tags: SubTag[] } | null>(null);
  type Loaded = { id: string; items: EventCard[]; cursor: string | null; error: string | null };
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [moreBusy, setMoreBusy] = useState(false);
  const [moreError, setMoreError] = useState<string | null>(null);
  const [attempt, setAttempt] = useState(0);
  const [cols, setCols] = useState(1);
  const gridRef = useRef<HTMLUListElement | null>(null);
  // Column count follows the CSS auto-fill grid, so it is read from the computed style.
  const gridNode = useCallback((el: HTMLUListElement | null) => {
    gridRef.current = el;
  }, []);
  const id = `${key}#${attempt}`;
  // Data belonging to an older id means the current request is still in flight.
  const loading = loaded?.id !== id;
  const items = loaded && !loading ? loaded.items : [];
  const cursor = loaded && !loading ? loaded.cursor : null;
  const error = (loaded && !loading ? loaded.error : null) ?? moreError;

  // Sub-category chips for the selected category (the website's row under the category bar).
  const parent = state.cat ?? state.tag;
  useEffect(() => {
    if (!parent) return;
    let live = true;
    getJson<SubTag[]>(`/api/subtags?tag=${encodeURIComponent(parent)}`).then(
      (tags) => live && setSubTags({ parent, tags }),
      () => live && setSubTags({ parent, tags: [] }),
    );
    return () => {
      live = false;
    };
  }, [parent]);
  const chips = parent && subTags?.parent === parent ? subTags.tags : [];

  useEffect(() => {
    const el = gridRef.current;
    if (!el) return;
    const read = () => setCols(Math.max(1, getComputedStyle(el).gridTemplateColumns.split(" ").filter(Boolean).length));
    const ro = new ResizeObserver(read);
    ro.observe(el);
    read();
    return () => ro.disconnect();
  }, [loading, items.length]);

  // Reload from the first page whenever the URL state (or Retry) changes.
  useEffect(() => {
    let live = true;
    const s = parseBrowseState(new URLSearchParams(key.split("?")[1] ?? ""));
    getJson<BrowsePage>(browseApiUrl(s, null)).then(
      (page) => live && (setMoreError(null), setLoaded({ id, items: page.items, cursor: page.nextCursor, error: null })),
      (e: unknown) =>
        live && setLoaded({ id, items: [], cursor: null, error: e instanceof Error ? e.message : "Could not load markets" }),
    );
    return () => {
      live = false;
    };
  }, [key, id]);

  const go = useCallback((next: BrowseState) => router.replace(browseHref(next) === "/" ? pathname : browseHref(next)), [router, pathname]);

  async function loadMore() {
    if (!cursor || moreBusy) return;
    setMoreBusy(true);
    try {
      const page = await getJson<BrowsePage>(browseApiUrl(state, cursor));
      setLoaded((prev) => (prev && prev.id === id ? { ...prev, items: [...prev.items, ...page.items], cursor: page.nextCursor } : prev));
      setMoreError(null);
    } catch (e) {
      setMoreError(e instanceof Error ? e.message : "Could not load more");
    } finally {
      setMoreBusy(false);
    }
  }

  const searching = state.q !== null;
  const category = parent ? (CATEGORIES.find((c) => c.slug === parent)?.label ?? null) : null;
  const featured = !searching ? (items[0] ?? null) : null;
  const allGrid = featured ? items.slice(1) : items;
  // While more pages exist, drop the trailing partial row so the grid is always full; the next page fills it.
  const gridItems = cursor && cols > 1 ? allGrid.slice(0, Math.floor(allGrid.length / cols) * cols || allGrid.length) : allGrid;

  return (
    <div className={styles.layout}>
      <div className={styles.wrap}>
        {searching ? (
          <>
            <h1 className={styles.heading}>
              <span>Results for &quot;{state.q}&quot;</span>
              <button type="button" className="btn" onClick={() => go({ ...state, q: null })}>
                Clear
              </button>
            </h1>
            <div className={styles.filters}>
              <div className={styles.sort} role="tablist" aria-label="Sort results">
                {SEARCH_SORTS.map((s) => (
                  <button key={s} type="button" role="tab" aria-selected={state.qsort === s} onClick={() => go({ ...state, qsort: s })}>
                    {SEARCH_SORT_LABEL[s]}
                  </button>
                ))}
              </div>
              <div className={styles.sort} role="tablist" aria-label="Status">
                {SEARCH_STATUSES.map((s) => (
                  <button key={s} type="button" role="tab" aria-selected={state.status === s} onClick={() => go({ ...state, status: s })}>
                    {STATUS_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>
          </>
        ) : (
          <>
            <div className={styles.titleRow}>
              <div>
                <h1 className={styles.title}>{category ?? "Markets"}</h1>
                <p className={`muted ${styles.sub}`}>Live prices from Polymarket. Click a price to open the ticket prefilled.</p>
              </div>
              <div className={styles.sort} role="tablist" aria-label="Sort">
                {BROWSE_SORTS.map((s) => (
                  <button key={s} type="button" role="tab" aria-selected={state.sort === s} onClick={() => go({ ...state, sort: s })}>
                    {SORT_LABEL[s]}
                  </button>
                ))}
              </div>
            </div>
            {chips.length > 0 ? (
              <div className={styles.chips} role="group" aria-label="Sub-categories">
                <button type="button" className={styles.pill} aria-pressed={state.tag === parent} onClick={() => go({ ...state, tag: parent, cat: null })}>
                  All
                </button>
                {chips.map((c) => (
                  <button key={c.slug} type="button" className={styles.pill} aria-pressed={state.tag === c.slug} onClick={() => go({ ...state, tag: c.slug, cat: parent })}>
                    {c.label}
                  </button>
                ))}
              </div>
            ) : null}
          </>
        )}

        {loading ? (
          <Skeletons />
        ) : error && items.length === 0 ? (
          <div className={styles.error} role="alert">
            <span>{error}</span>
            <button type="button" className="btn" onClick={() => setAttempt((n) => n + 1)}>Retry</button>
          </div>
        ) : items.length === 0 ? (
          <div className={`card muted ${styles.state}`}>{searching ? "No markets match that search." : "No markets found."}</div>
        ) : (
          <>
            {featured ? <FeaturedCard key={featured.id} card={featured} category={category} /> : null}
            {gridItems.length > 0 ? (
              <ul ref={gridNode} className={styles.grid}>
                {gridItems.map((card) => (
                  <EventGridCard key={card.id} card={card} category={category} />
                ))}
              </ul>
            ) : null}
            {error ? <div className={styles.error} role="alert">{error}</div> : null}
            {cursor ? (
              <button type="button" className={`btn ${styles.more}`} onClick={loadMore} disabled={moreBusy}>
                {moreBusy ? "Loading…" : "Load more"}
              </button>
            ) : null}
          </>
        )}
      </div>
      <aside className={styles.rail} aria-label="Sidebar" data-searching={state.q ? "true" : undefined}>
        <WatchlistCard />
        <BookCard />
        <ShortcutsCard />
      </aside>
    </div>
  );
}
