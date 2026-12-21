import { describe, expect, it } from "vitest";
import { multiDomain, multiPath, multiTicks } from "@/lib/multi-chart";

const s = (id: string, pts: [number, string][]) => ({ id, label: id, points: pts.map(([t, p]) => ({ t, p })) });

describe("multi-chart maths", () => {
  it("shares the time span and rounds the price ceiling up to a quarter", () => {
    const d = multiDomain([s("a", [[10, "0.2"], [20, "0.61"]]), s("b", [[5, "0.1"], [30, "0.3"]])]);
    expect(d).toEqual({ t0: 5, t1: 30, max: 0.75 });
  });

  it("handles empty input and clamps to [0.25, 1]", () => {
    expect(multiDomain([])).toEqual({ t0: 0, t1: 0, max: 1 });
    expect(multiDomain([s("a", [[1, "0.01"]])]).max).toBe(0.25);
    expect(multiDomain([s("a", [[1, "7"]])]).max).toBe(1);
  });

  it("builds quarter ticks and a path inside the padding", () => {
    expect(multiTicks(0.75)).toEqual([0, 0.25, 0.5, 0.75]);
    const pad = { top: 0, right: 0, bottom: 0, left: 0 };
    expect(multiPath([{ t: 0, p: "0" }, { t: 10, p: "1" }], { t0: 0, t1: 10, max: 1 }, 100, 50, pad)).toBe("M0.0 50.0L100.0 0.0");
  });
});
