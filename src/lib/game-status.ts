import type { GameInfo } from "./browse-types";

/** "LIVE · Q3 01:31", "Final", or "Dec 22, 8:15 PM" for a game that has not started. Display only. */
export function gameStatusLabel(g: GameInfo): string {
  if (g.status === "ended") return "Final";
  if (g.status === "live") {
    const parts = [g.period && g.period !== "NS" ? g.period : null, g.elapsed ? (/^\d+$/.test(g.elapsed) ? `${g.elapsed}'` : g.elapsed) : null].filter(Boolean);
    return parts.length ? `LIVE · ${parts.join(" ")}` : "LIVE";
  }
  const d = g.startTime ? new Date(g.startTime) : null;
  if (!d || Number.isNaN(d.getTime())) return "Upcoming";
  return d.toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
