import { describe, expect, it } from "vitest";
import { formatDelta, formatTokens, parseLimit } from "../src/limits.js";

describe("parseLimit", () => {
  it("accepts raw numbers", () => {
    expect(parseLimit(2000)).toBe(2000);
    expect(parseLimit(0)).toBe(0);
    expect(parseLimit(1500.9)).toBe(1500);
  });

  it("parses k / m suffixes case-insensitively", () => {
    expect(parseLimit("2k")).toBe(2000);
    expect(parseLimit("1.5K")).toBe(1500);
    expect(parseLimit("2 k tokens")).toBe(2000);
    expect(parseLimit("1m")).toBe(1_000_000);
    expect(parseLimit("8000 tokens")).toBe(8000);
  });

  it("strips underscores", () => {
    expect(parseLimit("12_000")).toBe(12_000);
  });

  it("throws on garbage", () => {
    expect(() => parseLimit("abc")).toThrow(/Invalid token limit/);
    expect(() => parseLimit(-5)).toThrow(/Invalid token limit/);
    expect(() => parseLimit(Number.NaN)).toThrow(/Invalid token limit/);
  });
});

describe("formatTokens", () => {
  it("formats across magnitudes", () => {
    expect(formatTokens(840)).toBe("840");
    expect(formatTokens(1840)).toBe("1.84 K");
    expect(formatTokens(2_100_000)).toBe("2.1 M");
  });
});

describe("formatDelta", () => {
  it("signs the delta", () => {
    expect(formatDelta(0)).toBe("0");
    expect(formatDelta(120)).toBe("+120");
    expect(formatDelta(-1200)).toBe("-1.2 K");
  });
});
