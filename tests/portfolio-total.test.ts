import { describe, expect, it } from "vitest";
import { portfolioTotal } from "@/lib/portfolio-total";

describe("portfolioTotal", () => {
  it("adds positions value and cash exactly", () => {
    expect(portfolioTotal("1283.4", "1250.40")).toBe("2533.8");
    expect(portfolioTotal("0.1", "0.2")).toBe("0.3");
  });

  it("is null when the positions value is unavailable or malformed", () => {
    expect(portfolioTotal(null, "10")).toBeNull();
    expect(portfolioTotal("abc", "10")).toBeNull();
  });
});
