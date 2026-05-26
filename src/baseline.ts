import { readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { AnalysisResult } from "./check.js";

export const BASELINE_FILE = ".promptsize.json";

/** Committed snapshot of token counts, keyed by entry name. */
export interface Baseline {
  version: 1;
  entries: Record<string, number>;
}

export async function loadBaseline(dir: string): Promise<Baseline | undefined> {
  try {
    const raw = await readFile(resolve(dir, BASELINE_FILE), "utf8");
    const parsed = JSON.parse(raw) as Partial<Baseline>;
    if (parsed && typeof parsed.entries === "object" && parsed.entries !== null) {
      return { version: 1, entries: parsed.entries as Record<string, number> };
    }
  } catch {
    // No baseline yet — that's fine.
  }
  return undefined;
}

export async function saveBaseline(dir: string, result: AnalysisResult): Promise<string> {
  const entries: Record<string, number> = {};
  for (const entry of result.entries) {
    if (!entry.error) entries[entry.name] = entry.tokens;
  }
  const baseline: Baseline = { version: 1, entries };
  const filepath = resolve(dir, BASELINE_FILE);
  await writeFile(filepath, `${JSON.stringify(baseline, null, 2)}\n`, "utf8");
  return filepath;
}
