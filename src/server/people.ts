import "server-only";
import { z } from "zod";
import type { LeaderboardRow, ProfileView } from "@/lib/discover-types";
import { getPublicClient } from "./polymarket";

const CACHE_TTL_MS = 60_000;
const CACHE_MAX = 100;
const LEADERBOARD_ROWS = 25;
const PROFILE_POSITIONS = 10;
const PROFILE_ACTIVITY = 15;

export const leaderboardQuery = z.object({
  window: z.enum(["day", "week", "month", "all"]).default("week"),
  sort: z.enum(["pnl", "volume"]).default("pnl"),
});
export const profileQuery = z.object({ wallet: z.string().regex(/^0x[0-9a-f]{40}$/i) });

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as T;
  const value = await load();
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), value });
  return value;
}

const short = (w: string) => `${w.slice(0, 6)}…${w.slice(-4)}`;

type RawRow = { rank: number; pnl: string; volume: string; wallet: string; userName?: string | null; profileImage?: string | null };

export function loadLeaderboard(input: z.infer<typeof leaderboardQuery>): Promise<LeaderboardRow[]> {
  return cached(`lb:${input.window}:${input.sort}`, async () => {
    const page = await getPublicClient()
      .listTraderLeaderboard({ window: input.window, sort: input.sort.toUpperCase(), pageSize: LEADERBOARD_ROWS } as never)
      .firstPage();
    return (page.items as unknown as RawRow[]).slice(0, LEADERBOARD_ROWS).map((r) => ({
      rank: r.rank,
      wallet: r.wallet,
      name: r.userName || short(r.wallet),
      avatar: r.profileImage ?? null,
      pnl: r.pnl,
      volume: r.volume,
    }));
  });
}

type RawProfile = { name?: string | null; pseudonym?: string | null; bio?: string | null; createdAt?: string | null; verifiedBadge?: boolean | null; profileImage?: string | null };
type RawStats = { tradedMarketCount?: number | null; biggestWin?: string | null; allTimePnl?: { economicPnl?: string | null; realizedPnl?: string | null; volume?: string | null; tradeCount?: number | null } | null };
type RawPosition = { title?: string | null; eventSlug?: string | null; outcome?: string | null; currentSize: string; avgPrice: string; currentPrice: string; currentValue: string; totalPnl: string };
type RawActivity = { timestamp: number; type: string; side?: string | null; title?: string | null; eventSlug?: string | null; outcome?: string | null; amount?: string | null; price?: string | null };

/** Null when Polymarket has no profile for the wallet. Each section degrades to empty on its own failure. */
export function loadProfile(wallet: string): Promise<ProfileView | null> {
  const user = wallet.toLowerCase();
  return cached(`profile:${user}`, async () => {
    const client = getPublicClient();
    const profile = (await client.fetchPublicProfile({ address: user } as never)) as unknown as RawProfile | null;
    if (!profile) return null;
    const [stats, positions, activity] = await Promise.all([
      client.fetchUserStats({ user } as never).catch(() => null) as Promise<RawStats | null>,
      client
        .listPositions({ user, pageSize: PROFILE_POSITIONS, sortBy: "CURRENT_VALUE", sortDirection: "DESC" } as never)
        .firstPage()
        .then((p) => p.items as unknown as RawPosition[])
        .catch(() => [] as RawPosition[]),
      client
        .listActivity({ user, pageSize: PROFILE_ACTIVITY } as never)
        .firstPage()
        .then((p) => p.items as unknown as RawActivity[])
        .catch(() => [] as RawActivity[]),
    ]);
    const all = stats?.allTimePnl;
    return {
      wallet: user,
      name: profile.name || profile.pseudonym || short(user),
      avatar: profile.profileImage ?? null,
      bio: profile.bio || null,
      joined: profile.createdAt ?? null,
      verified: profile.verifiedBadge === true,
      stats: {
        allTimePnl: all?.economicPnl ?? all?.realizedPnl ?? null,
        volume: all?.volume ?? null,
        trades: all?.tradeCount ?? null,
        markets: stats?.tradedMarketCount ?? null,
        biggestWin: stats?.biggestWin ?? null,
      },
      positions: positions.slice(0, PROFILE_POSITIONS).map((p) => ({
        title: p.title ?? "",
        eventSlug: p.eventSlug ?? null,
        outcome: p.outcome ?? "",
        size: p.currentSize,
        avgPrice: p.avgPrice,
        price: p.currentPrice,
        value: p.currentValue,
        pnl: p.totalPnl,
      })),
      activity: activity.slice(0, PROFILE_ACTIVITY).map((a) => ({
        time: a.timestamp,
        type: a.type,
        side: a.side ?? null,
        title: a.title ?? "",
        eventSlug: a.eventSlug ?? null,
        outcome: a.outcome ?? null,
        amount: a.amount ?? "0",
        price: a.price ?? null,
      })),
    };
  });
}

/** Test hook. */
export function clearPeopleCache(): void {
  cache.clear();
}
