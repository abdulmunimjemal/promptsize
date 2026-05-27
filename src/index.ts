/**
 * promptsize — size-limit for LLM prompts.
 *
 * Programmatic API. The CLI (`promptsize`) is the primary interface; this
 * module exposes the same machinery for embedding in custom tooling.
 */

export { analyze } from "./check.js";
export type {
  AnalysisResult,
  AnalyzeOptions,
  EntryResult,
  FileResult,
} from "./check.js";

export { loadConfig } from "./config.js";
export type { LoadedConfig, PromptEntry, PromptSizeConfig } from "./config.js";

export { collectFiles } from "./collect.js";
export type { CollectedFile } from "./collect.js";

export { BASELINE_FILE, loadBaseline, saveBaseline } from "./baseline.js";
export type { Baseline } from "./baseline.js";

export { countTokens, resolveEncoding } from "./tokenizer.js";
export type { EncodingName } from "./tokenizer.js";

export { formatDelta, formatTokens, parseLimit } from "./limits.js";

export { renderReport, toJson } from "./report.js";
export type { ReportOptions } from "./report.js";

export { VERSION } from "./version.js";
