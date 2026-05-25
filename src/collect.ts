import { readFile } from "node:fs/promises";
import { join } from "node:path";
import { glob } from "tinyglobby";

export interface CollectedFile {
  /** Path relative to the base directory, POSIX-style. */
  path: string;
  text: string;
}

/**
 * Resolve glob patterns to files (relative to `baseDir`) and read their
 * contents. Results are sorted by path for deterministic output.
 */
export async function collectFiles(
  patterns: string | string[],
  baseDir: string,
): Promise<CollectedFile[]> {
  const pats = Array.isArray(patterns) ? patterns : [patterns];
  const matches = await glob(pats, {
    cwd: baseDir,
    absolute: false,
    onlyFiles: true,
    dot: true,
  });
  matches.sort();

  const files: CollectedFile[] = [];
  for (const rel of matches) {
    const text = await readFile(join(baseDir, rel), "utf8");
    files.push({ path: rel, text });
  }
  return files;
}
