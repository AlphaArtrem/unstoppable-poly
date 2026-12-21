import type { GameInfo } from "@/lib/browse-types";
import { gameStatusLabel } from "@/lib/game-status";
import styles from "./game.module.css";

/** Teams, score and status for a sports game. `compact` is the card variant. */
export function GameScore({ game, compact = false }: { game: GameInfo; compact?: boolean }) {
  const [a, b] = game.teams;
  const hasScore = a.score !== null && b.score !== null;
  const label = gameStatusLabel(game);
  return (
    <div className={`${styles.game} ${compact ? styles.compact : ""}`} data-status={game.status} aria-label={`${a.name} versus ${b.name}, ${label}`}>
      <div className={styles.team}>
        {a.logo && !compact ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote team logo, no loader configured
          <img src={a.logo} alt="" width={28} height={28} referrerPolicy="no-referrer" />
        ) : null}
        <span className={styles.abbr} title={a.name}>{a.abbr}</span>
        {a.record && !compact ? <span className="muted">{a.record}</span> : null}
      </div>
      <div className={styles.mid}>
        <span className={`num ${styles.score}`}>{hasScore ? `${a.score} – ${b.score}` : (game.scoreText ?? "vs")}</span>
        <span className={`${styles.status} ${game.status === "live" ? styles.live : ""}`}>{label}</span>
      </div>
      <div className={`${styles.team} ${styles.right}`}>
        {b.record && !compact ? <span className="muted">{b.record}</span> : null}
        <span className={styles.abbr} title={b.name}>{b.abbr}</span>
        {b.logo && !compact ? (
          // eslint-disable-next-line @next/next/no-img-element -- remote team logo, no loader configured
          <img src={b.logo} alt="" width={28} height={28} referrerPolicy="no-referrer" />
        ) : null}
      </div>
    </div>
  );
}
