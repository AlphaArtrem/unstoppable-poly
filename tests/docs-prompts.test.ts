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

  // A private key must never pass through the assistant's chat or output.
  it.each(prompts)("$name never routes a private key through the chat", ({ text }) => {
    const lower = text.toLowerCase();
    expect(lower).not.toMatch(/ask me to paste/);
    if (/private key|polymarket_private_key|key mode/.test(lower)) {
      expect(lower).toContain("never paste it into this chat");
    }
  });

  it("README one-shot prompt is the same text as website/prompts/one-shot.md", () => {
    const readme = readFileSync(join(process.cwd(), "README.md"), "utf8");
    const block = readme.match(/Paste this:\n\n```text\n([\s\S]*?)```/)?.[1];
    expect(block).toBe(readFileSync(join(dir, "one-shot.md"), "utf8"));
  });
});
