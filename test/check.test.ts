import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { analyze } from "../src/check.js";
import type { PromptSizeConfig } from "../src/config.js";

const FIXTURES = resolve(dirname(fileURLToPath(import.meta.url)), "fixtures");

describe("analyze", () => {
  it("passes when prompts are within budget", async () => {
    const config: PromptSizeConfig = {
      limits: [{ name: "system", path: "prompts/system.md", limit: "1k" }],
    };
    const result = await analyze(config, { baseDir: FIXTURES });
    expect(result.ok).toBe(true);
    expect(result.entries[0]?.passed).toBe(true);
    expect(result.entries[0]?.tokens).toBeGreaterThan(0);
    expect(result.entries[0]?.overBy).toBe(0);
  });

  it("fails and reports overage when over budget", async () => {
    const config: PromptSizeConfig = {
      limits: [{ name: "system", path: "prompts/system.md", limit: 5 }],
    };
    const result = await analyze(config, { baseDir: FIXTURES });
    expect(result.ok).toBe(false);
    const entry = result.entries[0];
    expect(entry?.passed).toBe(false);
    expect(entry?.overBy).toBe((entry?.tokens ?? 0) - 5);
  });

  it("sums tokens across a glob and sorts files", async () => {
    const config: PromptSizeConfig = {
      limits: [{ name: "examples", path: "prompts/examples/*.md", limit: "10k" }],
    };
    const result = await analyze(config, { baseDir: FIXTURES });
    const entry = result.entries[0];
    expect(entry?.files.map((f) => f.path)).toEqual([
      "prompts/examples/one.md",
      "prompts/examples/two.md",
    ]);
    const sum = entry?.files.reduce((acc, f) => acc + f.tokens, 0);
    expect(entry?.tokens).toBe(sum);
  });

  it("computes delta against a baseline", async () => {
    const config: PromptSizeConfig = {
      limits: [{ name: "system", path: "prompts/system.md", limit: "1k" }],
    };
    const result = await analyze(config, {
      baseDir: FIXTURES,
      baseline: { version: 1, entries: { system: 1 } },
    });
    const entry = result.entries[0];
    expect(entry?.delta).toBe((entry?.tokens ?? 0) - 1);
  });

  it("errors (not throws) when no files match", async () => {
    const config: PromptSizeConfig = {
      limits: [{ name: "missing", path: "prompts/nope/*.md", limit: 100 }],
    };
    const result = await analyze(config, { baseDir: FIXTURES });
    expect(result.ok).toBe(false);
    expect(result.entries[0]?.error).toMatch(/No files matched/);
  });

  it("captures unknown-tokenizer errors per entry", async () => {
    const config: PromptSizeConfig = {
      limits: [{ name: "bad", path: "prompts/system.md", limit: 100, tokenizer: "made-up" }],
    };
    const result = await analyze(config, { baseDir: FIXTURES });
    expect(result.ok).toBe(false);
    expect(result.entries[0]?.error).toMatch(/Unknown tokenizer/);
  });
});
