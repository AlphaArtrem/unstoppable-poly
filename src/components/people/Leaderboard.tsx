"use client";

import Link from "next/link";
import { useState } from "react";
import type { LeaderboardRow, LeaderboardSort, LeaderboardWindow } from "@/lib/discover-types";
import { usd } from "../market/fmt";
import { useFetchJson } from "../market/useFetchJson";
import { signedUsd, tone } from "./format";
import styles from "./people.module.css";

const WINDOWS: [LeaderboardWindow, string][] = [["day", "Today"], ["week", "Weekly"], ["month", "Monthly"], ["all", "All time"]];
const SORTS: [LeaderboardSort, string][] = [["pnl", "Profit"], ["volume", "Volume"]];

export function Avatar({ name, src, className = "" }: { name: string; src: string | null; className?: string }) {
  return (
    <span className={`${styles.avatar} ${className}`} aria-hidden="true">
      {src ? (
        // eslint-disable-next-line @next/next/no-img-element -- remote profile image, no loader configured
        <img src={src} alt="" width={28} height={28} referrerPolicy="no-referrer" />
      ) : (
        name.slice(0, 1).toUpperCase()
      )}
    </span>
  );
}

export function Leaderboard() {
  const [window, setWindow] = useState<LeaderboardWindow>("week");
  const [sort, setSort] = useState<LeaderboardSort>("pnl");
  const res = useFetchJson<LeaderboardRow[]>(`/api/leaderboard?window=${window}&sort=${sort}`);
  const rows = res.data ?? [];
  return (
    <div className={styles.page}>
      <h1 className={styles.title}>Leaderboard</h1>
      <div className={styles.controls}>
        <div className={styles.seg} role="group" aria-label="Time window">
          {WINDOWS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={window === key} onClick={() => setWindow(key)}>{label}</button>
          ))}
        </div>
        <div className={styles.seg} role="group" aria-label="Rank by">
          {SORTS.map(([key, label]) => (
            <button key={key} type="button" aria-pressed={sort === key} onClick={() => setSort(key)}>{label}</button>
          ))}
        </div>
      </div>
      <section className={`card ${styles.panel}`} aria-label="Top traders">
        {res.error ? <p className={styles.empty} role="alert">{res.error}</p> : null}
        {res.loading ? <p className={styles.empty}>Loading leaderboard…</p> : null}
        {!res.loading && !res.error && rows.length === 0 ? <p className={styles.empty}>No traders for this window.</p> : null}
        {rows.length > 0 ? (
          <div className={styles.scroll}>
            <table className={`table-dense cards-sm ${styles.leaders}`}>
              <thead>
                <tr><th scope="col">#</th><th scope="col">Trader</th><th scope="col" className="num">Profit</th><th scope="col" className="num">Volume</th></tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.wallet}>
                    <td className="num muted">{r.rank}</td>
                    <td><Link className={styles.who} href={`/profile/${r.wallet}`}><Avatar name={r.name} src={r.avatar} />{r.name}</Link></td>
                    <td className={`num ${tone(r.pnl) === "pos" ? styles.pos : tone(r.pnl) === "neg" ? styles.neg : ""}`}>{signedUsd(r.pnl)}</td>
                    <td className="num">{usd(r.volume)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </section>
    </div>
  );
}
