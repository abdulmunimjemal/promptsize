/**
 * GitHub Action entrypoint. Bundled (deps inlined) into `action/index.js` so it
 * runs on a `node20` runner with no install step. Inputs arrive as `INPUT_*`
 * environment variables, the GitHub Actions convention.
 */
import { appendFile } from "node:fs/promises";
import { analyze } from "./check.js";
import { loadBaseline } from "./baseline.js";
import { loadConfig } from "./config.js";
import type { AnalysisResult } from "./check.js";
import { formatTokens } from "./limits.js";
import { renderReport } from "./report.js";

function getInput(name: string): string {
  return (process.env[`INPUT_${name.toUpperCase().replace(/ /g, "_")}`] ?? "").trim();
}

/** Emit a workflow `::error::` annotation (newlines must be escaped). */
function annotateError(title: string, message: string): void {
  const safe = message.replace(/\r?\n/g, "%0A");
  process.stdout.write(`::error title=${title}::${safe}\n`);
}

async function writeSummary(result: AnalysisResult): Promise<void> {
  const summaryPath = process.env.GITHUB_STEP_SUMMARY;
  if (!summaryPath) return;

  const rows = result.entries.map((e) => {
    if (e.error) return `| ${e.name} | — | — | ⚠️ ${e.error} |`;
    const status = e.passed ? "✅ within budget" : `❌ over by ${formatTokens(e.overBy)}`;
    return `| ${e.name} | ${formatTokens(e.tokens)} | ${formatTokens(e.limit)} | ${status} |`;
  });

  const md = [
    "### promptsize",
    "",
    "| Prompt | Tokens | Limit | Status |",
    "| --- | --- | --- | --- |",
    ...rows,
    "",
    result.ok ? "All prompts within budget." : "**One or more prompts are over budget.**",
    "",
  ].join("\n");

  await appendFile(summaryPath, md, "utf8");
}

async function run(): Promise<number> {
  const config = getInput("config");
  const why = getInput("why") === "true";

  const { config: cfg, dir } = await loadConfig(config || undefined);
  const baseline = await loadBaseline(dir);
  const result = await analyze(cfg, { baseDir: dir, baseline });

  process.stdout.write(renderReport(result, { why }));

  for (const entry of result.entries) {
    if (entry.passed) continue;
    const message = entry.error ?? `over budget by ${formatTokens(entry.overBy)} tokens (${entry.tokens}/${entry.limit})`;
    annotateError(`promptsize: ${entry.name}`, message);
  }

  await writeSummary(result);
  return result.ok ? 0 : 1;
}

run()
  .then((code) => process.exit(code))
  .catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    annotateError("promptsize", message);
    process.exit(1);
  });
