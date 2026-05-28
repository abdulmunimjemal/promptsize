import { fileURLToPath } from "node:url";
import { dirname, resolve } from "node:path";
import { describe, expect, it } from "vitest";
import { loadConfig } from "../src/config.js";

const FIXTURES = resolve(dirname(fileURLToPath(import.meta.url)), "fixtures");

describe("loadConfig", () => {
  it("loads an explicit JSON config", async () => {
    const { config, dir } = await loadConfig(resolve(FIXTURES, "promptsize.config.json"));
    expect(config.tokenizer).toBe("o200k_base");
    expect(config.limits).toHaveLength(2);
    expect(dir).toBe(FIXTURES);
  });

  it("auto-detects promptsize.config.json in cwd", async () => {
    const { config } = await loadConfig(undefined, FIXTURES);
    expect(config.limits[0]?.name).toBe("system prompt");
  });

  it("throws when an explicit config is missing", async () => {
    await expect(loadConfig(resolve(FIXTURES, "nope.json"))).rejects.toThrow(/not found/);
  });

  it("throws when no config exists in the directory", async () => {
    await expect(loadConfig(undefined, "/tmp")).rejects.toThrow(/No promptsize config/);
  });

  it("rejects a config with an empty limits array", async () => {
    await expect(loadConfig(resolve(FIXTURES, "invalid.config.json"))).rejects.toThrow(
      /non-empty "limits" array/,
    );
  });
});
