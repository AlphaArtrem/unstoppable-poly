import { describe, expect, it } from "vitest";
import { tradingMode } from "@/lib/jurisdiction";

describe("tradingMode", () => {
  it("is always OPEN because app-side jurisdiction gating is disabled", () => {
    expect(tradingMode({ country: "IE" }, true)).toBe("OPEN");
    expect(tradingMode({ country: "IE" }, false)).toBe("OPEN");
    expect(tradingMode({ country: "AR" }, true)).toBe("OPEN");
    expect(tradingMode({ country: "IR" }, true)).toBe("OPEN");
    expect(tradingMode(null, null)).toBe("OPEN");
  });
});
