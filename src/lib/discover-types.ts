/**
 * Discovery contract: event page extras (series tabs, rules, tags, related), comments and holders.
 * Routes (all GET, public data, standard `{ error: { code, message } }` envelope):
 *   /api/event-extra?slug=<event slug>                 -> EventExtra
 *   /api/comments?eventId=<id>&seriesId=<id>&cursor=   -> CommentsPage
 *   /api/holders?conditionId=<0x…>                     -> HolderGroup[]
 *   /api/subtags?tag=<category slug>                   -> SubTag[]
 */
import type { EventCard, GameInfo } from "./browse-types";

/** One sibling in a recurring series, e.g. "Solana above ___ on December 21?". */
export type SeriesEvent = { slug: string; title: string; endDate: string | null; closed: boolean };

export type EventTag = { slug: string; label: string };

export type EventExtra = {
  eventId: string;
  description: string | null;
  resolutionSource: string | null;
  startDate: string | null;
  endDate: string | null;
  volume: string | null;
  volume24h: string | null;
  liquidity: string | null;
  openInterest: string | null;
  tags: EventTag[];
  series: { id: string; slug: string; title: string } | null;
  /** Closed siblings, newest first. */
  past: SeriesEvent[];
  /** Open siblings, soonest first (includes the current one). */
  upcoming: SeriesEvent[];
  related: EventCard[];
  /** Live score and status for a sports game, else null. */
  game: GameInfo | null;
};

export type CommentDTO = {
  id: string;
  body: string;
  createdAt: string | null;
  name: string;
  avatar: string | null;
  likes: number;
  /** Replies, oldest first. Empty for a reply itself (the website nests one level). */
  replies: CommentDTO[];
};
export type CommentsPage = { items: CommentDTO[]; nextCursor: string | null };

export type Holder = { wallet: string; name: string; avatar: string | null; amount: string };
/** Holders of one outcome token. */
export type HolderGroup = { outcomeIndex: number; holders: Holder[] };

export type SubTag = { slug: string; label: string; count: number };

// ---- Public traders: leaderboard and profile pages -----------------------------------------------
//   /api/leaderboard?window=&sort=   -> LeaderboardRow[]
//   /api/profile?wallet=0x…          -> ProfileView

export type LeaderboardWindow = "day" | "week" | "month" | "all";
export type LeaderboardSort = "pnl" | "volume";
export type LeaderboardRow = { rank: number; wallet: string; name: string; avatar: string | null; pnl: string; volume: string };

export type ProfilePosition = { title: string; eventSlug: string | null; outcome: string; size: string; avgPrice: string; price: string; value: string; pnl: string };
export type ProfileTrade = { time: number; type: string; side: string | null; title: string; eventSlug: string | null; outcome: string | null; amount: string; price: string | null };
export type ProfileView = {
  wallet: string;
  name: string;
  avatar: string | null;
  bio: string | null;
  joined: string | null;
  verified: boolean;
  stats: { allTimePnl: string | null; volume: string | null; trades: number | null; markets: number | null; biggestWin: string | null };
  positions: ProfilePosition[];
  activity: ProfileTrade[];
};
