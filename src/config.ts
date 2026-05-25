import { readFile } from "node:fs/promises";
import { dirname, isAbsolute, resolve } from "node:path";
import { pathToFileURL } from "node:url";

/** A single prompt-budget entry. */
export interface PromptEntry {
  /** Display name. Defaults to the joined glob patterns. Used as the baseline key. */
  name?: string;
  /** One or more file paths / globs, resolved relative to the config file. */
  path: string | string[];
  /** Token budget: a number, or a string like `"2k"`. */
  limit: number | string;
  /** Per-entry tokenizer/model override (e.g. `"gpt-4o"`, `"cl100k_base"`). */
  tokenizer?: string;
}

/** Full promptsize configuration. */
export interface PromptSizeConfig {
  /** Default tokenizer/model for every entry. Defaults to `o200k_base`. */
  tokenizer?: string;
  /** The prompt budgets to enforce. */
  limits: PromptEntry[];
}

export interface LoadedConfig {
  config: PromptSizeConfig;
  /** Absolute path to the resolved config source (or `package.json`). */
  filepath: string;
  /** Directory globs and the baseline file are resolved against. */
  dir: string;
}

const CONFIG_FILES = [
  "promptsize.config.ts",
  "promptsize.config.mjs",
  "promptsize.config.js",
  "promptsize.config.cjs",
  "promptsize.config.json",
];

async function fileExists(path: string): Promise<boolean> {
  try {
    await readFile(path);
    return true;
  } catch {
    return false;
  }
}

function assertValid(config: unknown, source: string): asserts config is PromptSizeConfig {
  if (typeof config !== "object" || config === null) {
    throw new Error(`Config in ${source} must be an object.`);
  }
  const limits = (config as { limits?: unknown }).limits;
  if (!Array.isArray(limits) || limits.length === 0) {
    throw new Error(`Config in ${source} must have a non-empty "limits" array.`);
  }
  limits.forEach((entry, i) => {
    if (typeof entry !== "object" || entry === null) {
      throw new Error(`limits[${i}] in ${source} must be an object.`);
    }
    const e = entry as Record<string, unknown>;
    if (typeof e.path !== "string" && !Array.isArray(e.path)) {
      throw new Error(`limits[${i}].path in ${source} must be a string or string[].`);
    }
    if (typeof e.limit !== "number" && typeof e.limit !== "string") {
      throw new Error(`limits[${i}].limit in ${source} must be a number or string.`);
    }
  });
}

async function readConfigFile(filepath: string): Promise<unknown> {
  if (filepath.endsWith(".json")) {
    return JSON.parse(await readFile(filepath, "utf8"));
  }
  const mod = (await import(pathToFileURL(filepath).href)) as { default?: unknown };
  return mod.default ?? mod;
}

/**
 * Load configuration. Resolution order:
 *  1. `explicitPath` if given
 *  2. `promptsize.config.{ts,mjs,js,cjs,json}` in `cwd`
 *  3. the `promptsize` key in `package.json`
 */
export async function loadConfig(
  explicitPath?: string,
  cwd: string = process.cwd(),
): Promise<LoadedConfig> {
  if (explicitPath) {
    const filepath = isAbsolute(explicitPath) ? explicitPath : resolve(cwd, explicitPath);
    if (!(await fileExists(filepath))) {
      throw new Error(`Config file not found: ${filepath}`);
    }
    const raw = await readConfigFile(filepath);
    assertValid(raw, explicitPath);
    return { config: raw, filepath, dir: dirname(filepath) };
  }

  for (const name of CONFIG_FILES) {
    const filepath = resolve(cwd, name);
    if (await fileExists(filepath)) {
      const raw = await readConfigFile(filepath);
      assertValid(raw, name);
      return { config: raw, filepath, dir: cwd };
    }
  }

  const pkgPath = resolve(cwd, "package.json");
  if (await fileExists(pkgPath)) {
    const pkg = JSON.parse(await readFile(pkgPath, "utf8")) as { promptsize?: unknown };
    if (pkg.promptsize !== undefined) {
      assertValid(pkg.promptsize, "package.json#promptsize");
      return { config: pkg.promptsize, filepath: pkgPath, dir: cwd };
    }
  }

  throw new Error(
    `No promptsize config found in ${cwd}. ` +
      `Create promptsize.config.json (or add a "promptsize" key to package.json).`,
  );
}
