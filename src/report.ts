import pc from "picocolors";
import type { AnalysisResult, EntryResult } from "./check.js";
import { formatDelta, formatTokens } from "./limits.js";

export interface ReportOptions {
  /** List per-file token counts under each entry. */
  why?: boolean;
}

function entryLines(entry: EntryResult, options: ReportOptions): string[] {
  const lines: string[] = [];
  lines.push(`  ${pc.bold(entry.name)}`);

  if (entry.error) {
    lines.push(`  ${pc.red("✘")} ${pc.red(entry.error)}`);
    lines.push("");
    return lines;
  }

  lines.push(`  Limit:  ${formatTokens(entry.limit)} tokens`);

  const sizeLabel = `${formatTokens(entry.tokens)} tokens`;
  const size = entry.passed ? pc.green(sizeLabel) : pc.red(sizeLabel);
  lines.push(`  Size:   ${size}  ${pc.dim(`(${entry.encoding})`)}`);

  if (entry.passed) {
    let status = `  ${pc.green("✔")} within budget`;
    if (entry.delta !== null && entry.delta !== 0) {
      status += pc.dim(`  (${formatDelta(entry.delta)} vs baseline)`);
    }
    lines.push(status);
  } else {
    lines.push(`  ${pc.red("✘")} ${pc.red(`over budget by ${formatTokens(entry.overBy)} tokens`)}`);
  }

  if (options.why && entry.files.length > 0) {
    lines.push("");
    for (const file of entry.files) {
      lines.push(`    ${pc.dim(formatTokens(file.tokens).padStart(8))}  ${file.path}`);
    }
  }

  lines.push("");
  return lines;
}

/** Render the human-readable report (size-limit style). */
export function renderReport(result: AnalysisResult, options: ReportOptions = {}): string {
  const lines: string[] = ["", `  ${pc.bold("promptsize")}`, ""];
  for (const entry of result.entries) {
    lines.push(...entryLines(entry, options));
  }
  const overCount = result.entries.filter((e) => !e.passed).length;
  lines.push(
    result.ok
      ? pc.green("  All prompts within budget.")
      : pc.red(`  ${overCount} prompt${overCount === 1 ? "" : "s"} over budget.`),
  );
  lines.push("");
  return lines.join("\n");
}

/** Machine-readable result for `--json`. */
export function toJson(result: AnalysisResult): unknown {
  return {
    ok: result.ok,
    entries: result.entries.map((e) => ({
      name: e.name,
      patterns: e.patterns,
      encoding: e.encoding,
      tokens: e.tokens,
      limit: e.limit,
      passed: e.passed,
      overBy: e.overBy,
      delta: e.delta,
      files: e.files,
      ...(e.error ? { error: e.error } : {}),
    })),
  };
}
