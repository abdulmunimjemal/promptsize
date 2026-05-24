/** Parsing and formatting of token budgets. */

/**
 * Parse a token budget into an integer count.
 *
 * Accepts a raw number, or a string with an optional `k`/`m` suffix and an
 * optional trailing `tokens` word: `2000`, `"2k"`, `"1.5K"`, `"2 k tokens"`.
 */
export function parseLimit(input: number | string): number {
  if (typeof input === "number") {
    if (!Number.isFinite(input) || input < 0) {
      throw new Error(`Invalid token limit: ${input}`);
    }
    return Math.floor(input);
  }

  const cleaned = input.trim().toLowerCase().replace(/\s*tokens?$/, "").trim();
  const match = cleaned.match(/^([\d_]*\.?[\d_]+)\s*([km])?$/);
  if (!match || match[1] === undefined) {
    throw new Error(`Invalid token limit: "${input}" (try e.g. 2000, "2k", "1.5k").`);
  }

  let value = Number.parseFloat(match[1].replace(/_/g, ""));
  if (match[2] === "k") value *= 1_000;
  else if (match[2] === "m") value *= 1_000_000;
  return Math.round(value);
}

function round(value: number, digits: number): number {
  const factor = 10 ** digits;
  return Math.round(value * factor) / factor;
}

/** Human-friendly token count: `840`, `1.84 K`, `2.1 M`. */
export function formatTokens(count: number): string {
  if (count < 1_000) return `${count}`;
  if (count < 1_000_000) return `${round(count / 1_000, 2)} K`;
  return `${round(count / 1_000_000, 2)} M`;
}

/** Signed delta string for baseline comparisons: `+120`, `-1.2 K`, `0`. */
export function formatDelta(delta: number): string {
  if (delta === 0) return "0";
  const sign = delta > 0 ? "+" : "-";
  return `${sign}${formatTokens(Math.abs(delta))}`;
}
