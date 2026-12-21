import { beforeEach, describe, expect, it, vi } from "vitest";

const page = (items: unknown[]) => ({ firstPage: vi.fn(async () => ({ items, hasMore: false })) });
const client = {
  listTraderLeaderboard: vi.fn(),
  fetchPublicProfile: vi.fn(),
  fetchUserStats: vi.fn(),
  listPositions: vi.fn(),
  listActivity: vi.fn(),
};
vi.mock("@/server/polymarket", () => ({ getPublicClient: () => client }));

const { leaderboardQuery, profileQuery, loadLeaderboard, loadProfile, clearPeopleCache } = await import("@/server/people");
const { GET: leaderboardRoute } = await import("@/app/api/leaderboard/route");
const { GET: profileRoute } = await import("@/app/api/profile/route");

const W = `0x${"a".repeat(40)}`;

beforeEach(() => {
  clearPeopleCache();
  for (const fn of Object.values(client)) fn.mockReset();
});

describe("query validation", () => {
  it("defaults the leaderboard and rejects unknown windows", () => {
    expect(leaderboardQuery.parse({})).toEqual({ window: "week", sort: "pnl" });
    expect(leaderboardQuery.safeParse({ window: "year" }).success).toBe(false);
    expect(profileQuery.safeParse({ wallet: W }).success).toBe(true);
    expect(profileQuery.safeParse({ wallet: "0x12" }).success).toBe(false);
  });

  it("routes answer 400 for bad input without calling the SDK", async () => {
    expect((await leaderboardRoute(new Request("http://127.0.0.1/api/leaderboard?window=zzz"))).status).toBe(400);
    expect((await profileRoute(new Request("http://127.0.0.1/api/profile?wallet=nope"))).status).toBe(400);
    expect(client.listTraderLeaderboard).not.toHaveBeenCalled();
  });
});

describe("loadLeaderboard", () => {
  it("maps rows, falls back to a short wallet and sends the upper-case sort", async () => {
    client.listTraderLeaderboard.mockReturnValue(page([{ rank: 1, wallet: W, pnl: "10", volume: "100", userName: null, profileImage: null }]));
    const rows = await loadLeaderboard({ window: "day", sort: "volume" });
    expect(client.listTraderLeaderboard.mock.calls[0]![0]).toMatchObject({ window: "day", sort: "VOLUME" });
    expect(rows).toEqual([{ rank: 1, wallet: W, name: "0xaaaa…aaaa", avatar: null, pnl: "10", volume: "100" }]);
  });
});

describe("loadProfile", () => {
  it("returns null when Polymarket has no profile", async () => {
    client.fetchPublicProfile.mockResolvedValue(null);
    expect(await loadProfile(W)).toBeNull();
    const res = await profileRoute(new Request(`http://127.0.0.1/api/profile?wallet=${W}`));
    expect(res.status).toBe(404);
  });

  it("assembles stats, positions and activity, and survives a failing section", async () => {
    client.fetchPublicProfile.mockResolvedValue({ name: "Ann", bio: "", createdAt: "2026-01-01T00:00:00Z", verifiedBadge: true });
    client.fetchUserStats.mockResolvedValue({ tradedMarketCount: 7, biggestWin: "50", allTimePnl: { economicPnl: "123", volume: "999", tradeCount: 12 } });
    client.listPositions.mockReturnValue(page([{ title: "T", eventSlug: "e", outcome: "Yes", currentSize: "5", avgPrice: "0.4", currentPrice: "0.5", currentValue: "2.5", totalPnl: "0.5" }]));
    client.listActivity.mockReturnValue({ firstPage: vi.fn(async () => { throw new Error("boom"); }) });
    const p = (await loadProfile(W.toUpperCase().replace("0X", "0x")))!;
    expect(p).toMatchObject({ name: "Ann", bio: null, verified: true, stats: { allTimePnl: "123", volume: "999", trades: 12, markets: 7, biggestWin: "50" } });
    expect(p.positions).toEqual([{ title: "T", eventSlug: "e", outcome: "Yes", size: "5", avgPrice: "0.4", price: "0.5", value: "2.5", pnl: "0.5" }]);
    expect(p.activity).toEqual([]);
    expect(client.listPositions.mock.calls[0]![0]).toMatchObject({ user: W, sortBy: "CURRENT_VALUE" });
  });
});
