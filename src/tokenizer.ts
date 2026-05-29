/**
 * Token counting backed by `gpt-tokenizer` (pure JS, no native deps, offline).
 *
 * Counting is fully deterministic and network-free, which is exactly what a CI
 * gate needs. Anthropic / Gemini models don't ship public JS tokenizers, so we
 * approximate them with OpenAI's `o200k_base` — close enough for budgeting, and
 * we surface the encoding used so the number is never a black box.
 */

export type EncodingName = "o200k_base" | "cl100k_base" | "p50k_base" | "r50k_base";

const ENCODINGS: EncodingName[] = ["o200k_base", "cl100k_base", "p50k_base", "r50k_base"];

/**
 * Maps a model or encoding identifier to a tiktoken encoding. Longest-prefix
 * match, so `claude-3-5-sonnet-latest` resolves via the `claude` entry.
 */
const MODEL_PREFIXES: Array<[prefix: string, encoding: EncodingName]> = [
  // o200k_base — GPT-4o / 4.1 / 5 / o-series
  ["gpt-5", "o200k_base"],
  ["gpt-4.1", "o200k_base"],
  ["gpt-4o", "o200k_base"],
  ["o1", "o200k_base"],
  ["o3", "o200k_base"],
  ["o4", "o200k_base"],
  // Approximations for providers without a public JS tokenizer
  ["claude", "o200k_base"],
  ["gemini", "o200k_base"],
  // cl100k_base — GPT-4 / 3.5 / embeddings v2+
  ["gpt-4-", "cl100k_base"],
  ["gpt-4", "cl100k_base"],
  ["gpt-3.5", "cl100k_base"],
  ["text-embedding-3", "cl100k_base"],
  ["text-embedding-ada-002", "cl100k_base"],
  // legacy
  ["text-davinci-00", "p50k_base"],
  ["code-davinci", "p50k_base"],
  ["davinci", "r50k_base"],
  ["gpt2", "r50k_base"],
];

/** Resolve a user-supplied tokenizer/model name to a concrete encoding. */
export function resolveEncoding(nameOrModel?: string): EncodingName {
  if (!nameOrModel) return "o200k_base";
  const key = nameOrModel.trim().toLowerCase();
  if ((ENCODINGS as string[]).includes(key)) return key as EncodingName;

  let best: { prefix: string; encoding: EncodingName } | undefined;
  for (const [prefix, encoding] of MODEL_PREFIXES) {
    if (key.startsWith(prefix) && (!best || prefix.length > best.prefix.length)) {
      best = { prefix, encoding };
    }
  }
  if (best) return best.encoding;

  throw new Error(
    `Unknown tokenizer/model "${nameOrModel}". ` +
      `Use one of: ${ENCODINGS.join(", ")}, or a known model name (gpt-4o, gpt-4, claude-*, gemini-*).`,
  );
}

// Static imports (not lazy `import()`) so the whole tokenizer — encoding data
// included — bundles into the single self-contained file the GitHub Action
// runs. The startup cost of loading every encoding is negligible for a CI tool.
import { encode as encodeO200k } from "gpt-tokenizer/encoding/o200k_base";
import { encode as encodeCl100k } from "gpt-tokenizer/encoding/cl100k_base";
import { encode as encodeP50k } from "gpt-tokenizer/encoding/p50k_base";
import { encode as encodeR50k } from "gpt-tokenizer/encoding/r50k_base";

type Encoder = (text: string) => number[];

const ENCODERS: Record<EncodingName, Encoder> = {
  o200k_base: encodeO200k,
  cl100k_base: encodeCl100k,
  p50k_base: encodeP50k,
  r50k_base: encodeR50k,
};

/**
 * Count the tokens in `text` for a given encoding or model name. Async for API
 * stability (counting itself is synchronous under the hood).
 */
export async function countTokens(text: string, encodingOrModel?: string): Promise<number> {
  const encoding = resolveEncoding(encodingOrModel);
  return ENCODERS[encoding](text).length;
}
