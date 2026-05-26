import type { Baseline } from "./baseline.js";
import { collectFiles } from "./collect.js";
import type { PromptSizeConfig } from "./config.js";
import { parseLimit } from "./limits.js";
import { countTokens, resolveEncoding } from "./tokenizer.js";

export interface FileResult {
  path: string;
  tokens: number;
}

export interface EntryResult {
  name: string;
  patterns: string[];
  encoding: string;
  files: FileResult[];
  /** Total tokens across all matched files. */
  tokens: number;
  limit: number;
  passed: boolean;
  /** Tokens over the limit (0 when within budget). */
  overBy: number;
  /** Change vs baseline, or null when no baseline exists for this entry. */
  delta: number | null;
  /** Populated when the entry could not be evaluated (e.g. no files matched). */
  error?: string;
}

export interface AnalysisResult {
  entries: EntryResult[];
  /** True when every entry is within budget and error-free. */
  ok: boolean;
}

export interface AnalyzeOptions {
  /** Directory globs and baseline are resolved against. */
  baseDir: string;
  baseline?: Baseline | undefined;
}

/** Evaluate every configured prompt budget. */
export async function analyze(
  config: PromptSizeConfig,
  options: AnalyzeOptions,
): Promise<AnalysisResult> {
  const { baseDir, baseline } = options;
  const entries: EntryResult[] = [];

  for (const entry of config.limits) {
    const patterns = Array.isArray(entry.path) ? entry.path : [entry.path];
    const name = entry.name ?? patterns.join(", ");
    const tokenizer = entry.tokenizer ?? config.tokenizer;
    const baselineTokens = baseline?.entries[name];

    let encoding: string;
    let limit: number;
    try {
      encoding = resolveEncoding(tokenizer);
      limit = parseLimit(entry.limit);
    } catch (err) {
      entries.push({
        name,
        patterns,
        encoding: tokenizer ?? "o200k_base",
        files: [],
        tokens: 0,
        limit: 0,
        passed: false,
        overBy: 0,
        delta: null,
        error: err instanceof Error ? err.message : String(err),
      });
      continue;
    }

    const collected = await collectFiles(patterns, baseDir);
    if (collected.length === 0) {
      entries.push({
        name,
        patterns,
        encoding,
        files: [],
        tokens: 0,
        limit,
        passed: false,
        overBy: 0,
        delta: null,
        error: `No files matched: ${patterns.join(", ")}`,
      });
      continue;
    }

    const files: FileResult[] = [];
    let total = 0;
    for (const file of collected) {
      const tokens = await countTokens(file.text, encoding);
      files.push({ path: file.path, tokens });
      total += tokens;
    }

    const passed = total <= limit;
    entries.push({
      name,
      patterns,
      encoding,
      files,
      tokens: total,
      limit,
      passed,
      overBy: passed ? 0 : total - limit,
      delta: baselineTokens === undefined ? null : total - baselineTokens,
    });
  }

  return { entries, ok: entries.every((e) => e.passed && !e.error) };
}
