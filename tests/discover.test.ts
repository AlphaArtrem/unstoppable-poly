import { beforeEach, describe, expect, it, vi } from "vitest";

const page = (items: unknown[], extra: Record<string, unknown> = {}) => ({ firstPage: vi.fn(async () => ({ items, hasMore: false, ...extra })) });
const client = {
  fetchEvent: vi.fn(),
  fetchCommentsById: vi.fn(),
  listEvents: vi.fn(),
  listComments: vi.fn(),
  listMarketHolders: vi.fn(),
  fetchRelatedTagResources: vi.fn(),
};
vi.mock("@/server/polymarket", () => ({ getPublicClient: () => client }));

const { commentsQuery, extraQuery, holdersQuery, clearDiscoverCache, loadComments, loadEventExtra, loadHolders, loadSubTags } =
  await import("@/server/discover");
const { GET: extraRoute } = await import("@/app/api/event-extra/route");

const COND = `0x${"a".repeat(64)}`;

beforeEach(() => {
  clearDiscoverCache();
  for (const fn of Object.values(client)) fn.mockReset();
});

describe("query validation", () => {
  it("accepts good input and rejects bad slugs, ids and condition ids", () => {
    expect(extraQuery.safeParse({ slug: "solana-above-on-december-21-2026" }).success).toBe(true);
    expect(extraQuery.safeParse({ slug: "../etc" }).success).toBe(false);
    expect(commentsQuery.safeParse({ seriesId: "123" }).success).toBe(true);
    expect(commentsQuery.safeParse({ eventId: "12x" }).success).toBe(false);
    expect(holdersQuery.safeParse({ conditionId: COND }).success).toBe(true);
    expect(holdersQuery.safeParse({ conditionId: "0x12" }).success).toBe(false);
  });

  it("GET /api/event-extra answers 400 for an invalid slug", async () => {
    const res = await extraRoute(new Request("http://127.0.0.1:3737/api/event-extra?slug=a%2Fb"));
    expect(res.status).toBe(400);
  });
});

describe("loadEventExtra", () => {
  const event = {
    id: "9",
    title: "Solana above ___ on December 21?",
    description: "rules",
    tags: [
      { id: "1", slug: "crypto", label: "Crypto" },
      { id: "2", slug: "recurring", label: "Recurring" },
    ],
    series: [{ id: "77", slug: "sol-weekly", title: "Solana Weekly" }],
    schedule: { startDate: "2026-12-14", endDate: "2026-12-21" },
    metrics: { volume: "10", volume24hr: "2", liquidity: "5", openInterest: "1" },
    resolution: { source: "Binance" },
  };

  it("maps details, hides bookkeeping tags and loads series siblings", async () => {
    client.fetchEvent.mockResolvedValue(event);
    client.listEvents.mockImplementation((req: { seriesIds?: number[]; closed?: boolean }) =>
      req.seriesIds
        ? page([{ slug: req.closed ? "old" : "next", title: "t", schedule: { endDate: "2026-12-22" }, state: { closed: !!req.closed } }])
        : page([{ id: "5", slug: "other", title: "Other", markets: [] }, { id: "9", slug: "self", title: "Self", markets: [] }]),
    );
    const x = await loadEventExtra("self");
    expect(x.tags).toEqual([{ slug: "crypto", label: "Crypto" }]);
    expect(x.series).toEqual({ id: "77", slug: "sol-weekly", title: "Solana Weekly" });
    expect(x.upcoming.map((e) => e.slug)).toEqual(["next"]);
    expect(x.past.map((e) => e.slug)).toEqual(["old"]);
    expect(x.resolutionSource).toBe("Binance");
    expect(x.volume24h).toBe("2");
  });

  it("caches within the TTL", async () => {
    client.fetchEvent.mockResolvedValue({ ...event, series: [], tags: [] });
    await loadEventExtra("self");
    await loadEventExtra("self");
    expect(client.fetchEvent).toHaveBeenCalledTimes(1);
  });
});

describe("loadComments", () => {
  const raw = { id: "1", body: "hi", createdAt: "2026-12-20T00:00:00Z", reactionCount: 3, profile: { pseudonym: "bob" } };

  it("uses the Series thread when a series id is given", async () => {
    client.listComments.mockReturnValue(page([raw], { hasMore: true, nextCursor: "c2" }));
    const r = await loadComments({ seriesId: "77", eventId: "9" });
    expect(client.listComments.mock.calls[0]![0]).toMatchObject({ parentEntityId: "77", parentEntityType: "Series" });
    expect(r.items[0]).toMatchObject({ name: "bob", likes: 3, body: "hi" });
    expect(r.nextCursor).toBe("c2");
  });

  it("nests replies under their parent using the full thread", async () => {
    const reply = (id: string, parent: string) => ({ ...raw, id, body: `r${id}`, parentCommentID: parent });
    // page: top-level 10, its reply 11, and an orphan reply 21 whose parent 20 is on an older page
    client.listComments.mockReturnValue(page([{ ...raw, id: "10" }, reply("11", "10"), reply("21", "20")]));
    client.fetchCommentsById.mockImplementation(async ({ id }: { id: string }) =>
      id === "10" ? [{ ...raw, id: "10" }, reply("11", "10"), reply("12", "10")] : [{ ...raw, id: "20", body: "old parent" }, reply("21", "20")],
    );
    const r = await loadComments({ eventId: "9" });
    expect(r.items.map((c) => c.id)).toEqual(["10", "20"]);
    expect(r.items[0]!.replies.map((c) => c.id)).toEqual(["11", "12"]);
    expect(r.items[1]).toMatchObject({ body: "old parent" });
    expect(r.items[1]!.replies.map((c) => c.id)).toEqual(["21"]);
  });

  it("keeps replies from the page when the thread read fails", async () => {
    client.listComments.mockReturnValue(page([{ ...raw, id: "10" }, { ...raw, id: "11", parentCommentID: "10" }, { ...raw, id: "31", parentCommentID: "30" }]));
    client.fetchCommentsById.mockRejectedValue(new Error("rate limited"));
    const r = await loadComments({ eventId: "9" });
    expect(r.items.map((c) => c.id)).toEqual(["10", "31"]);
    expect(r.items[0]!.replies.map((c) => c.id)).toEqual(["11"]);
  });

  it("falls back to the Event thread and returns nothing without ids", async () => {
    client.listComments.mockReturnValue(page([]));
    await loadComments({ eventId: "9" });
    expect(client.listComments.mock.calls[0]![0]).toMatchObject({ parentEntityType: "Event" });
    expect(await loadComments({})).toEqual({ items: [], nextCursor: null });
  });
});

describe("loadHolders and loadSubTags", () => {
  it("shortens wallets without a name", async () => {
    client.listMarketHolders.mockReturnValue(page([{ holders: [{ wallet: `0x${"b".repeat(40)}`, amount: "5", outcomeIndex: 1 }] }]));
    const g = await loadHolders(COND);
    expect(g[0]!.outcomeIndex).toBe(1);
    expect(g[0]!.holders[0]!.name).toBe("0xbbbb…bbbb");
  });

  it("keeps active sub-tags, drops the parent and bookkeeping tags, sorts by count", async () => {
    client.fetchRelatedTagResources.mockResolvedValue([
      { slug: "crypto", label: "Crypto", activeEventsCount: 9 },
      { slug: "bitcoin", label: "Bitcoin", activeEventsCount: 4 },
      { slug: "solana", label: "Solana", activeEventsCount: 7 },
      { slug: "recurring", label: "Recurring", activeEventsCount: 50 },
      { slug: "dead", label: "Dead", activeEventsCount: 0 },
    ]);
    expect((await loadSubTags("crypto")).map((t) => t.slug)).toEqual(["solana", "bitcoin"]);
  });
});
