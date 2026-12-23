import styles from "./header.module.css";

const PATHS = {
  markets: "M4 19V9M10 19V5M16 19v-7M21 19H3",
  portfolio: "M5 7h14a2 2 0 012 2v9a2 2 0 01-2 2H5a2 2 0 01-2-2V9a2 2 0 012-2zM9 7V4.5h6V7M3 12.5h18",
  leaderboard: "M8 4h8v6a4 4 0 01-8 0zM8 6H4v1a4 4 0 004 4M16 6h4v1a4 4 0 01-4 4M12 14v6M8 20h8",
  alerts: "M6 8a6 6 0 1112 0c0 7 3 9 3 9H3s3-2 3-9M10 21h4",
  automation: "M4 12a8 8 0 0114-5.3L20 9M20 4v5h-5M20 12a8 8 0 01-14 5.3L4 15M4 20v-5h5",
} as const;

/** Tab-bar icon; hidden by CSS in the desktop header. */
export function NavIcon({ name }: { name: keyof typeof PATHS }) {
  return (
    <svg className={styles.navIcon} width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
