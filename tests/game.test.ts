import { describe, expect, it } from "vitest";
import { toGame, type GameSource } from "@/lib/game";
import { gameStatusLabel } from "@/lib/game-status";
import { toEventCard } from "@/lib/event-card";

const team = (name: string, abbreviation: string, ordering: string) => ({ name, abbreviation, ordering, logo: `https://x/${abbreviation}.png`, record: "1-0" });

// Recorded shape of a live Premier League event (Gamma, 2026-12-21): sport ordering "home".
const soccer: GameSource = {
  state: { live: true, ended: false },
  schedule: { startTime: "2026-12-21T20:45:00Z" },
  sports: { score: "3-4", elapsed: "71", period: "2H", sport: { ordering: "home" }, teams: [team("Away FC", "awy", "away"), team("Home FC", "hom", "home")] },
};

describe("toGame", () => {
  it("returns null without exactly two teams", () => {
    expect(toGame({})).toBeNull();
    expect(toGame({ sports: { teams: [team("A", "a", "home")] } })).toBeNull();
  });

  it("puts the league's lead team first and maps the score pair to it", () => {
    const g = toGame(soccer)!;
    expect(g.teams.map((t) => [t.abbr, t.score])).toEqual([["HOM", 3], ["AWY", 4]]);
    expect(g).toMatchObject({ status: "live", period: "2H", elapsed: "71", scoreText: null });
  });

  it("keeps non-pair esports scores as text, and marks ended games", () => {
    const g = toGame({
      state: { ended: true },
      sports: { score: "16-14,10-13,13-11", teams: [team("A", "a", "home"), team("B", "b", "away")] },
    })!;
    expect(g.status).toBe("ended");
    expect(g.scoreText).toBe("16-14,10-13,13-11");
    expect(g.teams.map((t) => t.score)).toEqual([null, null]);
  });

  it("treats a game with no state flags as upcoming", () => {
    expect(toGame({ sports: { period: "NS", teams: [team("A", "a", "away"), team("B", "b", "home")] } })!.status).toBe("upcoming");
  });

  it("is carried on the event card", () => {
    expect(toEventCard({ id: "1", ...soccer }).game?.status).toBe("live");
  });
});

describe("gameStatusLabel", () => {
  const base = toGame(soccer)!;
  it("formats live, final and upcoming", () => {
    expect(gameStatusLabel(base)).toBe("LIVE · 2H 71'");
    expect(gameStatusLabel({ ...base, status: "live", period: "Q3", elapsed: "01:31" })).toBe("LIVE · Q3 01:31");
    expect(gameStatusLabel({ ...base, status: "ended" })).toBe("Final");
    expect(gameStatusLabel({ ...base, status: "upcoming", startTime: null })).toBe("Upcoming");
    expect(gameStatusLabel({ ...base, status: "upcoming" })).toMatch(/Dec 2[12], \d{1,2}:\d{2} [AP]M/);
  });
});
