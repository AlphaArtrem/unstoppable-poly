"use client";

import { orderOutcomes } from "./outcome-order";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { defaultMarket, type EventDTO, type MarketDTO, type SelectedOutcome } from "@/lib/market";
import type { EventExtra } from "@/lib/discover-types";
import { ActivityPanel } from "./ActivityPanel";
import { EventInfo } from "./EventInfo";
import { GameScore } from "./GameScore";
import { SeriesTabs } from "./SeriesTabs";
import { useFetchJson } from "./useFetchJson";
import { MarketStrip, StripActions } from "./MarketStrip";
import { OrderBook } from "./OrderBook";
import { OutcomesRail } from "./OutcomesRail";
import { MultiChart } from "./MultiChart";
import { PriceChart } from "./PriceChart";
import multi from "./multichart.module.css";
import { Sheet } from "../Sheet";
import { usePhone } from "../usePhone";
import { TradeBar } from "./TradeBar";
import { TradeTape } from "./TradeTape";
import { TradeTicket } from "./TradeTicket";
import type { AccountMode } from "@/lib/wallet-protocol";
import { useWallet } from "../wallet/useWallet";
import styles from "./market.module.css";

type Props = {
  event: EventDTO;
  markets: MarketDTO[];
  initialAssetId?: string;
  initialSide?: "BUY" | "SELL";
  /** Key mode: server-known. Ignored in wallet mode, where a connected session decides. */
  configured: boolean;
  mode?: AccountMode;
  /** Server cap per order (MAX_ORDER_USDC), shown in the ticket footer. */
  maxOrderUsdc?: number | null;
};

const yesPrice = (m: MarketDTO) => Number(m.outcomes[0]?.price ?? -1);

/** Finds the market and outcome index that own `assetId`. */
function locate(markets: MarketDTO[], assetId: string | undefined) {
  if (!assetId) return null;
  for (const market of markets) {
    const side = market.outcomes.findIndex((o) => o.assetId === assetId);
    if (side >= 0) return { marketId: market.id, side };
  }
  return null;
}

export function MarketView({ event, markets, initialAssetId, initialSide, configured: serverConfigured, mode = "key", maxOrderUsdc = null }: Props) {
  const wallet = useWallet();
  const configured = mode === "wallet" ? wallet.connected : serverConfigured;
  const sorted = useMemo(() => [...markets].sort((a, b) => yesPrice(b) - yesPrice(a)), [markets]);
  const ordered = useMemo(() => orderOutcomes(markets, yesPrice), [markets]);
  const initial = useMemo(() => locate(markets, initialAssetId), [markets, initialAssetId]);
  const [filter, setFilter] = useState("");
  // The page opens on a market (see defaultMarket), so the chart, book and ticket are populated without a
  // click. Selecting never places anything.
  const topListed = useMemo(() => defaultMarket(sorted)?.id ?? null, [sorted]);
  const [marketId, setMarketId] = useState<string | null>(initial?.marketId ?? topListed);
  const [side, setSide] = useState(initial?.side ?? 0);
  const [sellToken, setSellToken] = useState(0);
  const [buyToken, setBuyToken] = useState(0);
  // Touch layout: the ticket and the outcome list are sheets. A Buy or Close link (?side=) opens the ticket
  // at once. On desktop Sheet ignores `open`, so the initial value has no effect there.
  const phone = usePhone();
  const [sheet, setSheet] = useState<"ticket" | "outcomes" | null>(initialSide && initial ? "ticket" : null);
  const [bookTab, setBookTab] = useState<"book" | "trades">("book");
  // After a Close click a remounted ticket (market change) must open on Sell too.
  const [closing, setClosing] = useState(false);
  const [chartMode, setChartMode] = useState<"selected" | "all">("selected");
  const filterRef = useRef<HTMLInputElement>(null);
  // Switching mode swaps the whole chart card, toggle included, so focus is put back on the new button.
  const modeRef = useRef<HTMLDivElement>(null);
  const refocusMode = useRef(false);
  useEffect(() => {
    if (!refocusMode.current) return;
    refocusMode.current = false;
    modeRef.current?.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus();
  }, [chartMode]);
  const pickMode = (mode: "selected" | "all") => {
    refocusMode.current = mode !== chartMode;
    setChartMode(mode);
  };
  const extra = useFetchJson<EventExtra>(`/api/event-extra?slug=${encodeURIComponent(event.slug)}`).data;

  const needle = filter.trim().toLowerCase();
  // The selected market stays visible even if unlisted (e.g. opened via ?asset=).
  const listed = ordered.filter((m) => m.listed || m.id === marketId);
  const visible = needle
    ? listed.filter((m) => m.title.toLowerCase().includes(needle) || m.question.toLowerCase().includes(needle))
    : listed;

  const market = markets.find((m) => m.id === marketId) ?? null;
  const outcome = market ? (market.outcomes[side] ?? market.outcomes[0] ?? null) : null;
  const selected: SelectedOutcome | null = market && outcome ? { market, outcome } : null;

  const isNo = side === 1;
  const listedCount = markets.filter((m) => m.listed).length;

  // "Close" in the positions list: select that outcome and put the ticket on Sell.
  const closePosition = useCallback(
    (assetId: string) => {
      const hit = locate(markets, assetId);
      if (!hit) return;
      setMarketId(hit.marketId);
      setSide(hit.side);
      setSellToken((n) => n + 1);
      setClosing(true);
      if (phone) setSheet("ticket");
    },
    [markets, phone],
  );

  const modeToggle =
    listedCount > 2 ? (
      <div ref={modeRef} className={multi.modeSeg} role="group" aria-label="Chart mode">
        <button type="button" aria-pressed={chartMode === "selected"} onClick={() => pickMode("selected")}>Selected outcome</button>
        <button type="button" aria-pressed={chartMode === "all"} onClick={() => pickMode("all")}>All outcomes</button>
      </div>
    ) : null;

  return (
    <div className={styles.page}>
      {extra?.game ? <GameScore game={extra.game} /> : null}
      <MarketStrip event={event} market={market} outcome={outcome} isNo={isNo} extra={extra} canPick={listedCount > 1} onPickOutcome={() => (phone ? setSheet("outcomes") : filterRef.current?.focus())} />
      <div className={styles.tabRow}>
        <SeriesTabs slug={event.slug} extra={extra} />
        <StripActions event={event} market={market} outcome={outcome} />
      </div>

      <div className={styles.workspace}>
        <Sheet open={sheet === "outcomes"} title="Choose outcome" onClose={() => setSheet(null)}>
          <OutcomesRail
            markets={visible}
            selectedId={marketId}
            filter={filter}
            onFilter={setFilter}
            onPick={(id) => {
              setMarketId(id);
              setSide(0);
              setClosing(false);
              if (phone) setSheet(null);
            }}
            filterRef={filterRef}
          />
        </Sheet>

        <section className={styles.centre} aria-label="Market data">
          {market && outcome ? (
            <>
              {chartMode === "all" && listedCount > 2 ? (
                <MultiChart markets={markets} modeToggle={modeToggle} />
              ) : (
                <PriceChart
                  assetId={outcome.assetId}
                  label={outcome.label}
                  modeToggle={modeToggle}
                />
              )}
              <div className={styles.bookTabs} role="group" aria-label="Show">
                <button type="button" aria-pressed={bookTab === "book"} onClick={() => setBookTab("book")}>Order book</button>
                <button type="button" aria-pressed={bookTab === "trades"} onClick={() => setBookTab("trades")}>Trades</button>
              </div>
              <div className={styles.books} data-tab={bookTab}>
                <OrderBook key={outcome.assetId} assetId={outcome.assetId} label={outcome.label} />
                <TradeTape key={`tape-${outcome.assetId}`} assetId={outcome.assetId} />
              </div>
            </>
          ) : (
            <div className={`card ${styles.empty}`}>Select an outcome to see its chart and order book.</div>
          )}
        </section>

        <Sheet open={sheet === "ticket"} title={market?.title ?? "Trade"} onClose={() => setSheet(null)}>
        <aside className={`${styles.ticketPane}`} data-slot="trade-ticket" data-asset-id={selected?.outcome.assetId}>
          <TradeTicket
            key={market?.id ?? "none"}
            selected={selected}
            configured={configured}
            initialSide={closing ? "SELL" : initialSide}
            outcomeIndex={side}
            onOutcomeChange={setSide}
            eventTitle={event.title}
            eventSlug={event.slug}
            maxOrderUsdc={maxOrderUsdc}
            accountMode={mode}
            sellToken={sellToken}
            buyToken={buyToken}
            onPlaced={() => setSheet(null)}
          />
        </aside>
        </Sheet>
      </div>

      <ActivityPanel markets={markets} configured={configured} mode={mode} onClose={closePosition} />
      <EventInfo extra={extra} market={market} />
      {market?.acceptingOrders ? (
        <TradeBar
          market={market}
          onBuy={(index) => {
            setSide(index);
            setClosing(false);
            setBuyToken((n) => n + 1);
            setSheet("ticket");
          }}
        />
      ) : null}
    </div>
  );
}
