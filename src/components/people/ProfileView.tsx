"use client";

import Link from "next/link";
import { useState } from "react";
import type { ProfileView as Profile } from "@/lib/discover-types";
import { topPositions } from "@/lib/profile-positions";
import { cents, shares, shortDate, usd } from "../market/fmt";
import { useFetchJson } from "../market/useFetchJson";
import { ago } from "../market/time";
import { Avatar } from "./Leaderboard";
import { signedUsd, tone } from "./format";
import styles from "./people.module.css";

const toneClass = (v: string | null) => (tone(v) === "pos" ? styles.pos : tone(v) === "neg" ? styles.neg : "");
const num = (n: number | null) => (n == null ? "-" : n.toLocaleString("en-US"));

function EventLink({ slug, title }: { slug: string | null; title: string }) {
  return slug ? <Link className={styles.ellipsis} href={`/market/${slug}`}>{title}</Link> : <span className={styles.ellipsis}>{title}</span>;
}

export function ProfilePage({ wallet }: { wallet: string }) {
  const res = useFetchJson<Profile>(`/api/profile?wallet=${wallet}`);
  const [now] = useState(() => Date.now());
  if (res.loading) return <p className="muted">Loading profile…</p>;
  if (res.error || !res.data) return <p className={styles.empty} role="alert">{res.error ?? "Profile not found"}</p>;
  const p = res.data;
  const positions = topPositions(p.positions);
  return (
    <div className={styles.page}>
      <section className={`card ${styles.head}`} aria-label="Profile">
        <Avatar name={p.name} src={p.avatar} className={styles.headAvatar} />
        <div className={styles.headText}>
          <h1>{p.name}{p.verified ? " ✓" : ""}</h1>
          <span className="muted num">{p.wallet.slice(0, 6)}…{p.wallet.slice(-4)}{p.joined ? ` · Joined ${shortDate(p.joined)}` : ""}</span>
          {p.bio ? <p className={styles.bio}>{p.bio}</p> : null}
        </div>
        <a href={`https://polymarket.com/profile/${p.wallet}`} target="_blank" rel="noopener noreferrer" className="btn">View on Polymarket ↗</a>
      </section>

      <dl className={styles.stats}>
        <div className={styles.stat}><dt>All-time profit</dt><dd className={`num ${toneClass(p.stats.allTimePnl)}`}>{signedUsd(p.stats.allTimePnl)}</dd></div>
        <div className={styles.stat}><dt>Volume</dt><dd className="num">{usd(p.stats.volume)}</dd></div>
        <div className={styles.stat}><dt>Trades</dt><dd className="num">{num(p.stats.trades)}</dd></div>
        <div className={styles.stat}><dt>Markets traded</dt><dd className="num">{num(p.stats.markets)}</dd></div>
        <div className={styles.stat}><dt>Biggest win</dt><dd className="num">{usd(p.stats.biggestWin)}</dd></div>
      </dl>

      <section className={`card ${styles.panel}`} aria-label="Top positions">
        <h2 className={styles.sect}>Top positions</h2>
        {positions.length === 0 ? <p className={styles.empty}>No open positions with a value above $0.</p> : (
          <div className={styles.scroll}>
            <table className="table-dense cards-sm">
              <thead><tr><th scope="col">Market</th><th scope="col">Outcome</th><th scope="col" className="num">Shares</th><th scope="col" className="num">Avg</th><th scope="col" className="num">Now</th><th scope="col" className="num">Value</th><th scope="col" className="num">P&amp;L</th></tr></thead>
              <tbody>
                {positions.map((x, i) => (
                  <tr key={`${x.title}-${x.outcome}-${i}`}>
                    <td data-cell="title"><EventLink slug={x.eventSlug} title={x.title} /></td>
                    <td data-label="Outcome">{x.outcome}</td>
                    <td className="num" data-label="Shares">{shares(x.size)}</td>
                    <td className="num" data-label="Avg">{cents(x.avgPrice)}</td>
                    <td className="num" data-label="Now">{cents(x.price)}</td>
                    <td className="num" data-label="Value">{usd(x.value)}</td>
                    <td className={`num ${toneClass(x.pnl)}`} data-label="P&amp;L">{signedUsd(x.pnl)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={`card ${styles.panel}`} aria-label="Recent activity">
        <h2 className={styles.sect}>Recent activity</h2>
        {p.activity.length === 0 ? <p className={styles.empty}>No recent activity.</p> : (
          <div className={styles.scroll}>
            <table className="table-dense cards-sm">
              <thead><tr><th scope="col">When</th><th scope="col">Type</th><th scope="col">Market</th><th scope="col">Outcome</th><th scope="col" className="num">Price</th><th scope="col" className="num">Amount</th></tr></thead>
              <tbody>
                {p.activity.map((a, i) => (
                  <tr key={`${a.time}-${i}`}>
                    <td className="muted" data-label="When">{ago(new Date(a.time).toISOString(), now)}</td>
                    <td data-label="Type">{a.side ? `${a.type} · ${a.side}` : a.type}</td>
                    <td data-cell="title"><EventLink slug={a.eventSlug} title={a.title} /></td>
                    <td data-label="Outcome">{a.outcome ?? "-"}</td>
                    <td className="num" data-label="Price">{a.price ? cents(a.price) : "-"}</td>
                    <td className="num" data-label="Amount">{usd(a.amount)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
