"use client";

import { useRouter } from "next/navigation";
import { useEffect, useId, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import type { BrowsePage, EventCard } from "@/lib/browse-types";
import type { LookupResult } from "@/lib/market";
import { SEARCH_INPUT_ID } from "@/lib/shortcuts";
import { routeSearchInput, rowView, searchHref } from "./browse/helpers";
import { Tile } from "./browse/EventGridCard";
import { pctText } from "./browse/helpers";
import styles from "./market/market.module.css";
import dd from "./search-dropdown.module.css";

const MIN_CHARS = 2;
const DEBOUNCE_MS = 200;

/**
 * Header search with a live dropdown. URLs/ids/slugs resolve via /api/lookup; free text shows matching
 * events as you type and Enter opens the full results page (see routeSearchInput).
 */
export function SearchBar() {
  const router = useRouter();
  const listId = useId();
  const [value, setValue] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [open, setOpen] = useState(false);
  const [hits, setHits] = useState<{ q: string; items: EventCard[] } | null>(null);
  const [active, setActive] = useState(-1);
  const wrapRef = useRef<HTMLFormElement>(null);

  const text = value.trim();
  const typeahead = text.length >= MIN_CHARS && routeSearchInput(text).action === "search";

  useEffect(() => {
    if (!typeahead) return;
    const ctl = new AbortController();
    const t = setTimeout(() => {
      fetch(`/api/search?q=${encodeURIComponent(text)}&limit=7`, { cache: "no-store", signal: ctl.signal })
        .then((r) => (r.ok ? (r.json() as Promise<BrowsePage>) : Promise.reject(new Error("search failed"))))
        .then((page) => setHits({ q: text, items: page.items }))
        .catch(() => {
          if (!ctl.signal.aborted) setHits({ q: text, items: [] });
        });
    }, DEBOUNCE_MS);
    return () => {
      clearTimeout(t);
      ctl.abort();
    };
  }, [text, typeahead]);

  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => {
      if (!wrapRef.current?.contains(e.target as Node)) setOpen(false);
    };
    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  const items = typeahead && hits?.q === text ? hits.items : [];
  const loading = typeahead && hits?.q !== text;
  const showList = open && typeahead;

  function go(href: string) {
    setOpen(false);
    router.push(href);
  }

  async function submit() {
    if (busy || !text) return;
    const route = routeSearchInput(text);
    if (route.action === "search") {
      setError(null);
      go(searchHref(route.q));
      return;
    }
    setBusy(true);
    setError(null);
    try {
      const res = await fetch(`/api/lookup?q=${encodeURIComponent(text)}`, { cache: "no-store" });
      const body: unknown = await res.json();
      if (!res.ok) {
        const code = (body as { error?: { code?: string } }).error?.code;
        if (route.fallbackQ && (res.status === 404 || code === "NOT_FOUND")) {
          go(searchHref(route.fallbackQ));
          return;
        }
        setError((body as { error?: { message?: string } }).error?.message ?? `Lookup failed (${res.status})`);
        return;
      }
      const { event, matched } = body as LookupResult;
      const asset = matched?.assetId ? `?asset=${encodeURIComponent(matched.assetId)}` : "";
      go(`/market/${encodeURIComponent(event.slug)}${asset}`);
    } catch {
      setError("Could not reach the lookup service");
    } finally {
      setBusy(false);
    }
  }

  function onSubmit(e: FormEvent) {
    e.preventDefault();
    const hit = showList && active >= 0 ? items[active] : undefined;
    if (hit) go(`/market/${encodeURIComponent(hit.slug)}`);
    else void submit();
  }

  function onKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      if (open) setOpen(false);
      else e.currentTarget.blur();
    } else if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      if (!showList || items.length === 0) return;
      e.preventDefault();
      const n = items.length;
      setActive((a) => (e.key === "ArrowDown" ? (a + 1) % n : (a - 1 + n) % n));
    }
  }

  return (
    <form ref={wrapRef} className={styles.searchForm} onSubmit={onSubmit} role="search">
      <input
        id={SEARCH_INPUT_ID}
        role="combobox"
        aria-expanded={showList}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        aria-keyshortcuts="Meta+K Control+K /"
        autoComplete="off"
        onKeyDown={onKeyDown}
        onFocus={() => setOpen(true)}
        className={styles.searchInput}
        value={value}
        onChange={(e) => {
          setValue(e.target.value);
          setActive(-1);
          setOpen(true);
        }}
        placeholder="Search markets or paste a Polymarket URL"
        aria-label="Search markets"
        disabled={busy}
      />
      {error ? <span className={styles.searchError} role="alert">{error}</span> : null}
      {showList ? (
        <div className={dd.panel}>
          <ul id={listId} role="listbox" aria-label="Matching markets">
            {items.map((card, i) => {
              const v = rowView(card);
              const top = card.top[0];
              return (
                <li key={card.id} id={`${listId}-${i}`} role="option" aria-selected={i === active}>
                  <button type="button" className={dd.row} data-active={i === active} onMouseEnter={() => setActive(i)} onClick={() => go(v.href)}>
                    <Tile title={v.title} image={v.image} size={36} />
                    <span className={dd.text}>
                      <span className={dd.title}>{v.title}</span>
                      <span className={dd.meta}>{v.volume} · Ends {v.ends}</span>
                    </span>
                    {top ? <span className={dd.price}><b className="num">{pctText(top.price)}</b><i>{top.label}</i></span> : null}
                  </button>
                </li>
              );
            })}
          </ul>
          {loading ? <p className={dd.note}>Searching…</p> : items.length === 0 ? <p className={dd.note}>No open markets match “{text}”.</p> : null}
          <button type="button" className={dd.all} onClick={() => go(searchHref(text))}>See all results for “{text}” →</button>
        </div>
      ) : null}
    </form>
  );
}
