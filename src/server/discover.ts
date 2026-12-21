import "server-only";
import { z } from "zod";
import type { CommentDTO, CommentsPage, EventExtra, HolderGroup, SeriesEvent, SubTag } from "@/lib/discover-types";
import { toGame } from "@/lib/game";
import { toEventCard, type EventCardSource } from "@/lib/event-card";
import { getPublicClient } from "./polymarket";
import { EXCLUDED_FROM_NEW_TAG_IDS } from "./browse";

const CACHE_TTL_MS = 60_000;
const CACHE_MAX = 200;
const SERIES_UPCOMING = 40;
const SERIES_PAST = 14;
/** Tags that describe bookkeeping, not the topic; hidden from the chips. */
const HIDDEN_TAGS = new Set(["recurring", "hide-from-new", "multi-strikes", "hit-price"]);

// ---- Query validation (system boundary) ---------------------------------------------------------

const slug = z.string().trim().min(1).max(200).regex(/^[a-z0-9][a-z0-9-]*$/i);
const numericId = z.string().regex(/^\d{1,18}$/);
const cursor = z.string().max(1024).optional();
const conditionId = z.string().regex(/^0x[0-9a-f]{64}$/i);

export const extraQuery = z.object({ slug });
export const commentsQuery = z.object({ eventId: numericId.optional(), seriesId: numericId.optional(), cursor });
export const holdersQuery = z.object({ conditionId });
export const subtagsQuery = z.object({ tag: slug });

// ---- Tiny cache so tab switches and polling do not hammer Gamma --------------------------------

const cache = new Map<string, { at: number; value: unknown }>();
async function cached<T>(key: string, load: () => Promise<T>): Promise<T> {
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < CACHE_TTL_MS) return hit.value as T;
  const value = await load();
  if (cache.size >= CACHE_MAX) cache.delete(cache.keys().next().value as string);
  cache.set(key, { at: Date.now(), value });
  return value;
}

type Ev = EventCardSource & {
  description?: string | null;
  createdAt?: string | null;
  slug?: string | null;
  state?: { closed?: boolean | null } | null;
  schedule?: { startDate?: string | null; endDate?: string | null } | null;
  metrics?: { volume?: string | null; volume24hr?: string | null; liquidity?: string | null; openInterest?: string | null } | null;
  resolution?: { source?: string | null } | null;
  tags?: { id: string; slug?: string | null; label?: string | null }[] | null;
  series?: { id: string; slug?: string | null; title?: string | null }[] | null;
};

const toSeriesEvent = (e: Ev): SeriesEvent => ({
  slug: e.slug ?? e.id,
  title: e.title ?? e.slug ?? e.id,
  endDate: e.schedule?.endDate ?? null,
  closed: e.state?.closed === true,
});

async function loadSiblings(seriesId: number) {
  const client = getPublicClient();
  const [open, closed] = await Promise.all([
    client.listEvents({ seriesIds: [seriesId], closed: false, order: "endDate", ascending: true, pageSize: SERIES_UPCOMING }).firstPage(),
    client.listEvents({ seriesIds: [seriesId], closed: true, order: "endDate", ascending: false, pageSize: SERIES_PAST }).firstPage(),
  ]);
  return { upcoming: (open.items as Ev[]).map(toSeriesEvent), past: (closed.items as Ev[]).map(toSeriesEvent) };
}

async function loadRelated(tagId: number, selfSlug: string) {
  const page = await getPublicClient()
    .listEvents({ tagIds: [tagId], excludeTagIds: EXCLUDED_FROM_NEW_TAG_IDS, order: "volume24hr", ascending: false, closed: false, pageSize: 8 })
    .firstPage();
  return (page.items as Ev[]).filter((e) => e.slug !== selfSlug).slice(0, 6).map(toEventCard);
}

export function loadEventExtra(eventSlug: string): Promise<EventExtra> {
  return cached(`extra:${eventSlug}`, async () => {
    const e = (await getPublicClient().fetchEvent({ slug: eventSlug })) as unknown as Ev;
    const tags = (e.tags ?? [])
      .filter((t) => t.slug && t.label && !HIDDEN_TAGS.has(t.slug))
      .map((t) => ({ slug: t.slug!, label: t.label! }));
    const series = e.series?.[0];
    const seriesId = series ? Number(series.id) : NaN;
    const topicTag = (e.tags ?? []).find((t) => t.slug && !HIDDEN_TAGS.has(t.slug) && !["weekly", "daily", "monthly"].includes(t.slug));
    const [siblings, related] = await Promise.all([
      Number.isInteger(seriesId) ? loadSiblings(seriesId).catch(() => ({ upcoming: [], past: [] })) : { upcoming: [], past: [] },
      topicTag && Number.isInteger(Number(topicTag.id)) ? loadRelated(Number(topicTag.id), eventSlug).catch(() => []) : [],
    ]);
    return {
      eventId: e.id,
      description: e.description ?? null,
      resolutionSource: e.resolution?.source ?? null,
      startDate: e.schedule?.startDate ?? null,
      endDate: e.schedule?.endDate ?? null,
      volume: e.metrics?.volume ?? null,
      volume24h: e.metrics?.volume24hr ?? null,
      liquidity: e.metrics?.liquidity ?? null,
      openInterest: e.metrics?.openInterest ?? null,
      tags,
      series: series ? { id: series.id, slug: series.slug ?? "", title: series.title ?? "" } : null,
      ...siblings,
      related,
      game: toGame(e),
    };
  });
}

// ---- Comments ---------------------------------------------------------------------------------

type RawComment = {
  id: string;
  body?: string | null;
  createdAt?: string | null;
  reactionCount?: number | null;
  profile?: { name?: string | null; pseudonym?: string | null; profileImage?: string | null } | null;
  userAddress?: string | null;
  parentCommentID?: string | null;
};

const MAX_THREAD_FETCHES = 8;

const toCommentDTO = (c: RawComment): CommentDTO => ({
  id: c.id,
  body: c.body ?? "",
  createdAt: c.createdAt ?? null,
  name: c.profile?.name || c.profile?.pseudonym || (c.userAddress ? `${c.userAddress.slice(0, 6)}…${c.userAddress.slice(-4)}` : "anon"),
  avatar: c.profile?.profileImage ?? null,
  likes: c.reactionCount ?? 0,
  replies: [],
});

/**
 * The list endpoint is flat: replies sit in it beside their parents, linked by parentCommentID.
 * Nest them one level, like the website. A parent whose reply is on this page is re-read as a
 * thread (parent first, then every reply) so the full conversation shows, and so a parent that
 * is on an older page still appears. If the thread read fails we keep what the page had.
 */
async function nestReplies(rows: RawComment[]): Promise<CommentDTO[]> {
  const parentIds = [...new Set(rows.map((r) => r.parentCommentID).filter((id): id is string => Boolean(id)))].slice(0, MAX_THREAD_FETCHES);
  const threads = new Map<string, RawComment[]>();
  await Promise.all(
    parentIds.map(async (id) => {
      try {
        threads.set(id, (await getPublicClient().fetchCommentsById({ id })) as unknown as RawComment[]);
      } catch {
        /* fall back to the replies already on this page */
      }
    }),
  );
  const tops = new Map<string, CommentDTO>();
  const order: string[] = [];
  const top = (raw: RawComment) => {
    if (!tops.has(raw.id)) {
      tops.set(raw.id, toCommentDTO(raw));
      order.push(raw.id);
    }
    return tops.get(raw.id)!;
  };
  for (const r of rows) if (!r.parentCommentID) top(r);
  for (const [pid, thread] of threads) {
    const parent = thread.find((t) => t.id === pid);
    if (!parent) continue;
    const dto = top(parent);
    dto.replies = thread.filter((t) => t.parentCommentID === pid).map(toCommentDTO);
  }
  // Replies whose thread could not be read: attach to a parent on this page, else show as plain comments.
  for (const r of rows) {
    if (!r.parentCommentID) continue;
    const parent = tops.get(r.parentCommentID);
    if (parent) {
      if (!parent.replies.some((x) => x.id === r.id)) parent.replies.push(toCommentDTO(r));
    } else {
      top(r);
    }
  }
  return order.map((id) => tops.get(id)!);
}

export function loadComments(input: z.infer<typeof commentsQuery>): Promise<CommentsPage> {
  // The website shows the series thread for recurring markets; their events carry no comments of their own.
  const useSeries = input.seriesId !== undefined;
  const id = useSeries ? input.seriesId : input.eventId;
  if (!id) return Promise.resolve({ items: [], nextCursor: null });
  return cached(`comments:${useSeries ? "s" : "e"}:${id}:${input.cursor ?? ""}`, async () => {
    const paginator = getPublicClient().listComments({
      parentEntityId: id,
      parentEntityType: useSeries ? "Series" : "Event",
      pageSize: 20,
      order: "createdAt",
      ascending: false,
    } as never) as unknown as {
      firstPage(): Promise<{ items: RawComment[]; hasMore: boolean; nextCursor?: string | null }>;
      from(c: never): { firstPage(): Promise<{ items: RawComment[]; hasMore: boolean; nextCursor?: string | null }> };
    };
    const page = await (input.cursor ? paginator.from(input.cursor as never) : paginator).firstPage();
    return {
      items: await nestReplies(page.items),
      nextCursor: page.hasMore ? (page.nextCursor ?? null) : null,
    };
  });
}

// ---- Top holders -----------------------------------------------------------------------------

type RawHolderGroup = {
  holders?: { wallet: string; amount: string; name?: string | null; pseudonym?: string | null; profileImageOptimized?: string | null; profileImage?: string | null; outcomeIndex?: number }[];
};

export function loadHolders(id: string): Promise<HolderGroup[]> {
  return cached(`holders:${id}`, async () => {
    const page = await getPublicClient()
      .listMarketHolders({ conditionIds: [id] as never, pageSize: 10 })
      .firstPage();
    return (page.items as unknown as RawHolderGroup[]).map((g, i) => ({
      outcomeIndex: g.holders?.[0]?.outcomeIndex ?? i,
      holders: (g.holders ?? []).slice(0, 10).map((h) => ({
        wallet: h.wallet,
        name: h.name || h.pseudonym || `${h.wallet.slice(0, 6)}…${h.wallet.slice(-4)}`,
        avatar: h.profileImageOptimized ?? h.profileImage ?? null,
        amount: h.amount,
      })),
    }));
  });
}

// ---- Sub-categories (the website's chips under a category) ---------------------------------------

export function loadSubTags(tag: string): Promise<SubTag[]> {
  return cached(`subtags:${tag}`, async () => {
    const rows = (await getPublicClient().fetchRelatedTagResources({ slug: tag } as never)) as unknown as {
      slug: string;
      label: string;
      activeEventsCount?: number | null;
    }[];
    return rows
      .filter((r) => (r.activeEventsCount ?? 0) > 0 && r.slug !== tag && !HIDDEN_TAGS.has(r.slug))
      .map((r) => ({ slug: r.slug, label: r.label, count: r.activeEventsCount ?? 0 }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 14);
  });
}

/** Test hook. */
export function clearDiscoverCache(): void {
  cache.clear();
}
