import type { GameInfo } from "./browse-types";

/** Structural subset of the Gamma event fields that describe a sports game. Every field may be missing. */
export type GameSource = {
  state?: { live?: boolean | null; ended?: boolean | null } | null;
  schedule?: { startTime?: string | null } | null;
  sports?: {
    score?: string | null;
    elapsed?: string | null;
    period?: string | null;
    teams?: { name?: string | null; abbreviation?: string | null; logo?: string | null; record?: string | null; ordering?: string | null }[] | null;
    sport?: { ordering?: string | null } | null;
  } | null;
};

const PAIR = /^(\d{1,3})-(\d{1,3})$/;

/**
 * Pure. Null unless the event is a two-team game (`sports.teams`). The score string is "a-b" with `a`
 * belonging to the team whose `ordering` matches the league's (`sport.ordering`), the same order the
 * website prints. Esports map scores ("16-14,10-13") have no single pair, so they stay in `scoreText`.
 */
export function toGame(event: GameSource): GameInfo | null {
  const sports = event.sports;
  const raw = (sports?.teams ?? []).filter((t) => t.name);
  if (!sports || raw.length !== 2) return null;
  const lead = sports.sport?.ordering;
  const sorted = lead && raw[1]!.ordering === lead && raw[0]!.ordering !== lead ? [raw[1]!, raw[0]!] : raw;
  const text = sports.score?.trim() || null;
  const m = text ? PAIR.exec(text) : null;
  const status = event.state?.ended ? "ended" : event.state?.live ? "live" : "upcoming";
  return {
    teams: sorted.map((t, i) => ({
      name: t.name!,
      abbr: (t.abbreviation || t.name!.slice(0, 3)).toUpperCase(),
      logo: t.logo ?? null,
      record: t.record || null,
      score: m ? Number(m[i + 1]) : null,
    })) as GameInfo["teams"],
    scoreText: m ? null : text,
    status,
    period: sports.period || null,
    elapsed: sports.elapsed || null,
    startTime: event.schedule?.startTime ?? null,
  };
}
