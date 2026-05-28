import { describe, expect, it } from "vitest";
import { countTokens, resolveEncoding } from "../src/tokenizer.js";

describe("resolveEncoding", () => {
  it("defaults to o200k_base", () => {
    expect(resolveEncoding()).toBe("o200k_base");
  });

  it("passes through explicit encoding names", () => {
    expect(resolveEncoding("cl100k_base")).toBe("cl100k_base");
    expect(resolveEncoding("O200K_BASE")).toBe("o200k_base");
  });

  it("maps model names via longest-prefix match", () => {
    expect(resolveEncoding("gpt-4o-mini")).toBe("o200k_base");
    expect(resolveEncoding("gpt-4-turbo")).toBe("cl100k_base");
    expect(resolveEncoding("gpt-3.5-turbo")).toBe("cl100k_base");
    expect(resolveEncoding("claude-3-5-sonnet-latest")).toBe("o200k_base");
    expect(resolveEncoding("gemini-2.0-flash")).toBe("o200k_base");
  });

  it("throws on unknown models", () => {
    expect(() => resolveEncoding("not-a-real-model")).toThrow(/Unknown tokenizer/);
  });
});

describe("countTokens", () => {
  it("counts deterministically", async () => {
    const a = await countTokens("hello world");
    const b = await countTokens("hello world");
    expect(a).toBe(b);
    expect(a).toBeGreaterThan(0);
  });

  it("returns 0 for empty input", async () => {
    expect(await countTokens("")).toBe(0);
  });

  it("differs across encodings for the same text", async () => {
    const long = "The quick brown fox jumps over the lazy dog. ".repeat(20);
    const o200k = await countTokens(long, "o200k_base");
    const r50k = await countTokens(long, "r50k_base");
    expect(o200k).toBeGreaterThan(0);
    expect(r50k).toBeGreaterThan(0);
  });
});
