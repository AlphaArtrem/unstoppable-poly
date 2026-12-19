/** Date/time helpers for the event page. Display only. */

const ET = "America/New_York";

/** "Dec 21" in the market's resolution timezone (Polymarket's daily series resolve at noon ET). */
export function tabLabel(iso: string | null, fallback: string): string {
  if (!iso) return fallback;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? fallback : d.toLocaleDateString("en-US", { month: "short", day: "numeric", timeZone: ET });
}

/** Parts for a countdown, or null when the date is missing, invalid or past. */
export function countdown(iso: string | null, now: number): { days: number; hrs: number; mins: number } | null {
  if (!iso) return null;
  const ms = new Date(iso).getTime() - now;
  if (!Number.isFinite(ms) || ms <= 0) return null;
  const mins = Math.floor(ms / 60_000);
  return { days: Math.floor(mins / 1440), hrs: Math.floor((mins % 1440) / 60), mins: mins % 60 };
}

/** "4mo ago", "3h ago"; falls back to a date for anything older than a year. */
export function ago(iso: string | null, now: number): string {
  if (!iso) return "";
  const s = Math.max(0, Math.floor((now - new Date(iso).getTime()) / 1000));
  if (!Number.isFinite(s)) return "";
  if (s < 60) return "just now";
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86_400) return `${Math.floor(s / 3600)}h ago`;
  if (s < 2_592_000) return `${Math.floor(s / 86_400)}d ago`;
  if (s < 31_536_000) return `${Math.floor(s / 2_592_000)}mo ago`;
  return `${Math.floor(s / 31_536_000)}y ago`;
}
