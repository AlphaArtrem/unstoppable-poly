"use client";

import { useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { formatCents, formatTick } from "@/lib/chart";
import { multiDomain, multiPath, multiTicks, type Series } from "@/lib/multi-chart";
import { HISTORY_RANGES, type HistoryDTO, type HistoryRange } from "@/lib/live-types";
import type { MarketDTO } from "@/lib/market";
import styles from "./chart.module.css";
import multi from "./multichart.module.css";

const HEIGHT = 240;
const PAD = { top: 8, right: 8, bottom: 18, left: 36 };
const MAX_SERIES = 5;
const COLORS = ["#4fd1a5", "#6aa8ff", "#f2b84b", "#ff8f73", "#b58cff"];
const LABELS: Record<HistoryRange, string> = { "1h": "1H", "6h": "6H", "1d": "1D", "1w": "1W", "1m": "1M", max: "All" };

type Loaded = { key: string; series: Series[] };

/** One line per market (Yes price) for the event's top markets, on a shared axis. */
export function MultiChart({ markets, modeToggle }: { markets: MarketDTO[]; modeToggle?: ReactNode }) {
  const top = useMemo(
    () =>
      markets
        .filter((m) => m.listed && m.outcomes[0])
        .sort((a, b) => Number(b.outcomes[0]!.price ?? 0) - Number(a.outcomes[0]!.price ?? 0))
        .slice(0, MAX_SERIES),
    [markets],
  );
  const [range, setRange] = useState<HistoryRange>("1d");
  const [loaded, setLoaded] = useState<Loaded | null>(null);
  const [width, setWidth] = useState(320);
  const box = useRef<HTMLDivElement>(null);
  const key = `${top.map((m) => m.id).join(",")}:${range}`;

  useEffect(() => {
    const el = box.current;
    if (!el) return;
    const ro = new ResizeObserver(([e]) => e && setWidth(Math.max(120, Math.floor(e.contentRect.width))));
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    Promise.all(
      top.map(async (m): Promise<Series> => {
        const res = await fetch(`/api/history?assetId=${encodeURIComponent(m.outcomes[0]!.assetId)}&range=${range}`, { signal: controller.signal });
        const body = (await res.json().catch(() => null)) as HistoryDTO | null;
        return { id: m.id, label: m.title, points: res.ok && body && "points" in body ? body.points : [] };
      }),
    )
      .then((series) => setLoaded({ key, series }))
      .catch(() => {
        if (!controller.signal.aborted) setLoaded({ key, series: [] });
      });
    return () => controller.abort();
  }, [key, top, range]);

  const current = loaded?.key === key ? loaded.series : null;
  const dom = useMemo(() => multiDomain(current ?? []), [current]);
  const ticks = multiTicks(dom.max);
  const yOf = (p: number) => PAD.top + (1 - p / dom.max) * (HEIGHT - PAD.top - PAD.bottom);
  const hasData = current?.some((s) => s.points.length > 0) ?? false;

  return (
    <section className={`card ${styles.chart}`} aria-label="All outcomes price history">
      <div className={styles.header}>
        {modeToggle}
        <div className={styles.ranges} role="group" aria-label="Range">
          {HISTORY_RANGES.map((r) => (
            <button key={r} type="button" aria-pressed={r === range} onClick={() => setRange(r)}>{LABELS[r]}</button>
          ))}
        </div>
      </div>
      <ul className={multi.legend}>
        {top.map((m, i) => (
          <li key={m.id}>
            <i style={{ background: COLORS[i] }} />
            <span>{m.title}</span>
            <b className="num">{formatCents(Number(m.outcomes[0]!.price ?? 0))}</b>
          </li>
        ))}
      </ul>
      <div ref={box} className={styles.plot} style={{ height: HEIGHT }}>
        {!current && <div className={styles.note}>Loading…</div>}
        {current && !hasData && <div className={styles.note}>No trades in this range</div>}
        {current && hasData && (
          <svg width={width} height={HEIGHT} role="img" aria-label="Yes price of the top outcomes" className={styles.svg}>
            {ticks.map((p) => (
              <g key={p}>
                <line className={styles.grid} x1={PAD.left} x2={width - PAD.right} y1={yOf(p)} y2={yOf(p)} />
                <text className={styles.axis} x={PAD.left - 4} y={yOf(p)} textAnchor="end" dominantBaseline="middle">{Math.round(p * 100)}%</text>
              </g>
            ))}
            {[0, 1, 2, 3].map((i) => {
              const t = dom.t0 + ((dom.t1 - dom.t0) * i) / 3;
              const x = PAD.left + ((width - PAD.left - PAD.right) * i) / 3;
              return (
                <text key={i} className={styles.axis} x={x} y={HEIGHT - 4} textAnchor={i === 0 ? "start" : i === 3 ? "end" : "middle"}>
                  {formatTick(t, range)}
                </text>
              );
            })}
            {current.map((s, i) => (
              <path key={s.id} className={multi.line} stroke={COLORS[i]} d={multiPath(s.points, dom, width, HEIGHT, PAD)} />
            ))}
          </svg>
        )}
      </div>
    </section>
  );
}
