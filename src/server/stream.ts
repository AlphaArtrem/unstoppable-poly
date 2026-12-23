import "server-only";
import { RequestRejectedError } from "@polymarket/client";
import {
  applyPriceChanges,
  applyTickSize,
  fromSnapshot,
  toBookDTO,
  type BookState,
  type SnapshotPayload,
} from "@/lib/book-state";
import type { TradePrint } from "@/lib/live-types";
import { classifyError } from "./markets";
import { getPublicClient } from "./polymarket";

export const BOOK_THROTTLE_MS = 250; // <= 4 book messages per second
export const PING_MS = 15_000;
/** How long a new subscriber waits for the live snapshot before fetching the book itself. */
export const SNAPSHOT_WAIT_MS = 1000;

/** The slice of an SDK market event this stream reads. */
export type MarketEvent = { topic?: string; type: string; payload: Record<string, any> }; // eslint-disable-line @typescript-eslint/no-explicit-any
export type MarketSubscription = AsyncIterable<MarketEvent> & { close(): unknown };
export type Subscribe = (assetId: string) => Promise<MarketSubscription>;

const defaultSubscribe: Subscribe = async (assetId) =>
  (await getPublicClient().subscribe([{ topic: "market", assetIds: [assetId] }])) as unknown as MarketSubscription;

/** `timestamp` is the venue time of the last change in the book, on the same clock as live events. */
export type FetchedBook = SnapshotPayload & { timestamp?: number | null };
export type FetchBook = (assetId: string) => Promise<FetchedBook>;

const defaultFetchBook: FetchBook = async (assetId) => {
  const { bids, asks, tickSize, timestamp } = await getPublicClient().fetchOrderBook({ assetId });
  return { bids, asks, tickSize: String(tickSize), timestamp };
};

export function encodeSse(event: string, data: unknown): string {
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

/**
 * SSE byte stream of one asset's live book and trades. Closes the SDK subscription and clears
 * every timer when `signal` aborts, the consumer cancels, or the SDK fails.
 *
 * All viewers share one SDK client, and the venue sends a `book` snapshot only when an asset is first
 * subscribed on the connection. A viewer joining later gets price changes with nothing to apply them
 * to, so after SNAPSHOT_WAIT_MS the book is fetched and the changes received meanwhile are replayed.
 */
export function openMarketStream(
  assetId: string,
  signal: AbortSignal,
  subscribe: Subscribe = defaultSubscribe,
  fetchBook: FetchBook = defaultFetchBook,
): ReadableStream<Uint8Array> {
  const encoder = new TextEncoder();
  let teardown: (closeController: boolean) => void = () => undefined;

  return new ReadableStream<Uint8Array>({
    start(controller) {
      let closed = false;
      let sub: MarketSubscription | null = null;
      let state: BookState | null = null;
      let dirty = false;
      let lastBookAt = 0;
      let flushTimer: ReturnType<typeof setTimeout> | null = null;
      let seedTimer: ReturnType<typeof setTimeout> | null = null;
      /** Changes received before any book, in order; null once a book is set or none exists. */
      let pending: MarketEvent[] | null = [];
      /** Venue time of the fetched book; older live events are already part of it. */
      let seededAt = 0;

      const send = (event: string, data: unknown) => {
        if (!closed) controller.enqueue(encoder.encode(encodeSse(event, data)));
      };
      const closeSub = () => {
        if (!sub) return;
        const s = sub;
        sub = null;
        Promise.resolve()
          .then(() => s.close())
          .catch((err: unknown) => console.error("[stream] close failed:", err instanceof Error ? err.name : "unknown"));
      };
      const pingTimer = setInterval(() => send("ping", {}), PING_MS);

      const finish = (closeController: boolean) => {
        if (closed) return;
        closed = true;
        clearInterval(pingTimer);
        if (flushTimer) clearTimeout(flushTimer);
        flushTimer = null;
        if (seedTimer) clearTimeout(seedTimer);
        seedTimer = null;
        pending = null;
        signal.removeEventListener("abort", onAbort);
        closeSub();
        if (closeController) controller.close();
      };
      const onAbort = () => finish(true);
      teardown = finish;

      const flushBook = () => {
        flushTimer = null;
        if (closed || !dirty || !state) return;
        dirty = false;
        lastBookAt = Date.now();
        send("book", toBookDTO(state));
      };
      // Always sends the latest state; at most one message per BOOK_THROTTLE_MS.
      const scheduleBook = () => {
        dirty = true;
        if (flushTimer) return;
        const wait = lastBookAt + BOOK_THROTTLE_MS - Date.now();
        if (wait <= 0) flushBook();
        else flushTimer = setTimeout(flushBook, wait);
      };

      const setBook = (book: SnapshotPayload) => {
        state = fromSnapshot(book);
        pending = null;
        if (seedTimer) clearTimeout(seedTimer);
        seedTimer = null;
        scheduleBook();
      };

      const fail = (err: unknown) => {
        const { code, message } = classifyError(err);
        send("error", { code, message });
        finish(true);
      };

      const seedBook = async () => {
        seedTimer = null;
        try {
          const book = await fetchBook(assetId);
          // A live snapshot that arrived during the fetch is newer: keep it.
          if (closed || state) return;
          const missed = pending ?? [];
          seededAt = book.timestamp ?? 0; // Unknown: replay everything; sizes are totals, not deltas.
          setBook(book);
          missed.forEach(handle);
        } catch (err) {
          if (closed || state) return;
          // Closed markets have no book. Stay open and quiet; polling would only repeat the 404.
          if (err instanceof RequestRejectedError && err.status === 404) pending = null;
          else fail(err); // The client falls back to polling and reconnects.
        }
      };

      const handle = (event: MarketEvent) => {
        const p = event.payload;
        const isBookEvent = event.type === "book" || event.type === "price_change" || event.type === "tick_size_change";
        if (isBookEvent && typeof p.timestamp === "number" && p.timestamp < seededAt) return;
        switch (event.type) {
          case "book":
            if (String(p.assetId) !== assetId) return;
            setBook(p as SnapshotPayload);
            return;
          case "price_change":
            if (!state) {
              pending?.push(event);
              return;
            }
            state = applyPriceChanges(state, p.priceChanges ?? [], assetId);
            scheduleBook();
            return;
          case "tick_size_change":
            if (String(p.assetId) !== assetId) return;
            if (!state) {
              pending?.push(event);
              return;
            }
            state = applyTickSize(state, String(p.newTickSize));
            scheduleBook();
            return;
          case "last_trade_price": {
            if (String(p.assetId) !== assetId) return;
            const side = String(p.side).toUpperCase();
            if (side !== "BUY" && side !== "SELL") return;
            const trade: TradePrint = {
              price: String(p.price),
              size: p.size == null ? null : String(p.size),
              side,
              t: typeof p.timestamp === "number" ? p.timestamp : Date.now(),
            };
            send("trade", trade);
            return;
          }
        }
      };

      const run = async () => {
        try {
          const opened = await subscribe(assetId);
          if (closed) {
            sub = opened;
            closeSub();
            return;
          }
          sub = opened;
          seedTimer = setTimeout(() => void seedBook(), SNAPSHOT_WAIT_MS);
          for await (const event of opened) {
            if (closed) break;
            handle(event);
          }
          finish(true);
        } catch (err) {
          if (!closed) fail(err);
        }
      };

      if (signal.aborted) finish(true);
      else {
        signal.addEventListener("abort", onAbort, { once: true });
        void run();
      }
    },
    cancel() {
      teardown(false);
    },
  });
}
