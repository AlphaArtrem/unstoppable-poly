"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import type { EventExtra, SeriesEvent } from "@/lib/discover-types";
import { tabLabel } from "./time";
import styles from "./series.module.css";

const VISIBLE = 5;

function Menu({ label, items, current }: { label: string; items: SeriesEvent[]; current: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: PointerEvent) => !ref.current?.contains(e.target as Node) && setOpen(false);
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("pointerdown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  if (items.length === 0) return null;
  return (
    <div className={styles.menuWrap} ref={ref}>
      <button type="button" className={styles.tab} aria-haspopup="listbox" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {label}
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" aria-hidden="true"><path d="M6 9l6 6 6-6" /></svg>
      </button>
      {open ? (
        <ul className={styles.menu} role="listbox" aria-label={label}>
          {items.map((e) => (
            <li key={e.slug}>
              <Link href={`/market/${encodeURIComponent(e.slug)}`} aria-current={e.slug === current ? "page" : undefined} onClick={() => setOpen(false)}>
                <span>{tabLabel(e.endDate, e.title)}</span>
                <span className={styles.menuTitle}>{e.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/**
 * The website's "Past | Dec 20 | Dec 21 | Dec 22 | More" strip for recurring series. Renders nothing for
 * events that are not part of a series with other open or past siblings.
 */
export function SeriesTabs({ slug, extra }: { slug: string; extra: EventExtra | null }) {
  if (!extra || !extra.series) return null;
  const { past, upcoming } = extra;
  if (past.length + upcoming.length < 2) return null;
  // Keep the current event inside the visible window even when it is far down the list.
  const idx = Math.max(0, upcoming.findIndex((e) => e.slug === slug));
  const start = Math.min(Math.max(0, idx - 1), Math.max(0, upcoming.length - VISIBLE));
  const shown = upcoming.slice(start, start + VISIBLE);
  const more = [...upcoming.slice(0, start), ...upcoming.slice(start + VISIBLE)];
  // Several events can share a day (sports, repeats): add the title so the tabs can be told apart.
  const dates = shown.map((e) => tabLabel(e.endDate, e.title));
  const label = (i: number) => (dates.indexOf(dates[i]!) === dates.lastIndexOf(dates[i]!) ? dates[i]! : `${dates[i]} · ${shown[i]!.title}`);
  const currentIsPast = past.some((e) => e.slug === slug);
  return (
    <nav className={styles.bar} aria-label={`${extra.series.title} dates`}>
      <Menu label={currentIsPast ? tabLabel(past.find((e) => e.slug === slug)?.endDate ?? null, "Past") : "Past"} items={past} current={slug} />
      {shown.map((e, i) => {
        const active = e.slug === slug;
        return (
          <Link key={e.slug} href={`/market/${encodeURIComponent(e.slug)}`} className={`${styles.tab} ${active ? styles.active : ""}`} aria-current={active ? "page" : undefined} title={e.title}>
            <span className={styles.tabText}>{label(i)}</span>
          </Link>
        );
      })}
      <Menu label="More" items={more} current={slug} />
    </nav>
  );
}
