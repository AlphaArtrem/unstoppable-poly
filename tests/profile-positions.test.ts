import { describe, expect, it } from "vitest";
import { topPositions } from "@/lib/profile-positions";
import { isTerminalFailure } from "@/components/automation/pollPolicy";
import type { ProfilePosition } from "@/lib/discover-types";

const pos = (title: string, value: string): ProfilePosition => ({
  title, eventSlug: null, outcome: "Yes", size: "1", avgPrice: "0.5", price: "0.5", value, pnl: "0",
});

describe("topPositions", () => {
  it("drops zero-value positions and sorts by value descending", () => {
    const out = topPositions([pos("a", "5"), pos("dead", "0"), pos("b", "50.5"), pos("bad", "x")]);
    expect(out.map((p) => p.title)).toEqual(["b", "a"]);
  });
  it("returns an empty list when nothing is worth anything", () => {
    expect(topPositions([pos("dead", "0.00")])).toEqual([]);
  });
});

describe("isTerminalFailure", () => {
  it("stops on 403 only", () => {
    expect(isTerminalFailure({ status: 403 })).toBe(true);
    expect(isTerminalFailure({ status: 500 })).toBe(false);
    expect(isTerminalFailure({})).toBe(false);
    expect(isTerminalFailure(null)).toBe(false);
  });
});
