import type { Category } from "./browse-types";

/**
 * Curated Browse categories. `client.listTags({ isCarousel: true })` returns a single tag, so the
 * list is fixed here. Slugs resolved with `fetchTag` on 2026-11-14 and 2026-12-20 and 2026-12-22 (external-facts F22);
 * the numeric tag id is looked up at runtime and cached, never hard-coded.
 */
export const CATEGORIES: readonly Category[] = [
  { slug: "breaking", label: "Breaking" },
  { slug: "politics", label: "Politics" },
  { slug: "sports", label: "Sports" },
  { slug: "crypto", label: "Crypto" },
  { slug: "finance", label: "Finance" },
  { slug: "geopolitics", label: "Geopolitics" },
  { slug: "tech", label: "Tech" },
  { slug: "ai", label: "AI" },
  { slug: "elections", label: "Elections" },
  { slug: "pop-culture", label: "Culture" },
  { slug: "economy", label: "Economy" },
  { slug: "world", label: "World" },
  { slug: "esports", label: "Esports" },
  { slug: "iran", label: "Iran" },
  { slug: "earnings", label: "Earnings" },
  { slug: "mention-markets", label: "Mentions" },
  { slug: "commodities", label: "Commodities" },
  { slug: "weather", label: "Weather" },
  { slug: "climate-science", label: "Climate & Science" },
];

export const CATEGORY_SLUGS = CATEGORIES.map((c) => c.slug) as [string, ...string[]];
