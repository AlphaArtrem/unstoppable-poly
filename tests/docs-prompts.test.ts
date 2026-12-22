import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

// Every AI prompt lives in website/prompts/<slug>.md and is imported into the docs site.
const dir = join(process.cwd(), "website", "prompts");
const prompts = readdirSync(dir)
  .filter((name) => name.endsWith(".md"))
  .map((name) => ({ name, text: readFileSync(join(dir, name), "utf8") }));

describe("AI prompts", () => {
  it("finds the prompt files", () => {
    expect(prompts.length).toBeGreaterThanOrEqual(9);
  });

  it.each(prompts)("$name keeps both safety rules", ({ text }) => {
    const lower = text.toLowerCase();
    expect(lower).toContain("never place, sign or submit a live order");
    expect(lower).toContain("never print secrets");
  });

  it.each(prompts)("$name names the product or is generic, with no stale names", ({ text }) => {
    expect(text).not.toMatch(/pmterm/i);
    expect(text).not.toMatch(/local-polymarket-terminal/i);
    expect(text).not.toMatch(/Local Polymarket/i);
    // Generic prompts are allowed; a prompt that names the product must use the current name.
    if (/polymarket terminal|\bUSP\b/i.test(text)) {
      expect(text).toContain("Unstoppable Poly");
    }
  });
});
