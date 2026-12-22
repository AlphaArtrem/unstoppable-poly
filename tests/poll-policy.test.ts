import { describe, expect, it } from "vitest";
import { isTerminalFailure, WALLET_MODE_FAILURE } from "@/components/automation/pollPolicy";

describe("automation poll policy", () => {
  it("stops polling only on a 403", () => {
    expect(isTerminalFailure({ status: 403 })).toBe(true);
    expect(isTerminalFailure({ status: 500 })).toBe(false);
    expect(isTerminalFailure({})).toBe(false);
    expect(isTerminalFailure(null)).toBe(false);
  });

  it("reports the needs-key notice in wallet mode without a request", () => {
    expect(WALLET_MODE_FAILURE.code).toBe("AUTOMATION_NEEDS_KEY");
    expect(isTerminalFailure(WALLET_MODE_FAILURE)).toBe(true);
  });
});
