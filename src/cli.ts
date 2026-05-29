#!/usr/bin/env node
import { parseArgs } from "node:util";
import pc from "picocolors";
import { BASELINE_FILE, loadBaseline, saveBaseline } from "./baseline.js";
import { analyze } from "./check.js";
import { loadConfig } from "./config.js";
import { renderReport, toJson } from "./report.js";
import { VERSION } from "./version.js";

const HELP = `
  ${pc.bold("promptsize")} — size-limit for LLM prompts

  ${pc.bold("Usage")}
    promptsize [options]

  ${pc.bold("Options")}
    -c, --config <path>   Path to config file (default: auto-detect)
        --why             Show per-file token breakdown
        --json            Output machine-readable JSON
        --save            Write current sizes to ${BASELINE_FILE} and exit
        --silent          Suppress the report (exit code only)
    -h, --help            Show this help
    -v, --version         Show version

  ${pc.bold("Exit codes")}
    0  all prompts within budget
    1  one or more prompts over budget
    2  configuration or runtime error

  ${pc.dim("Docs: https://github.com/abdulmunimjemal/promptsize")}
`;

async function main(): Promise<number> {
  const { values } = parseArgs({
    options: {
      config: { type: "string", short: "c" },
      why: { type: "boolean", default: false },
      json: { type: "boolean", default: false },
      save: { type: "boolean", default: false },
      silent: { type: "boolean", default: false },
      help: { type: "boolean", short: "h", default: false },
      version: { type: "boolean", short: "v", default: false },
    },
    allowPositionals: false,
  });

  if (values.help) {
    process.stdout.write(`${HELP}\n`);
    return 0;
  }
  if (values.version) {
    process.stdout.write(`${VERSION}\n`);
    return 0;
  }

  const { config, dir } = await loadConfig(values.config);
  const baseline = await loadBaseline(dir);
  const result = await analyze(config, { baseDir: dir, baseline });

  if (values.save) {
    const filepath = await saveBaseline(dir, result);
    if (!values.silent) process.stdout.write(`${pc.green("✔")} Saved baseline to ${filepath}\n`);
    return 0;
  }

  if (values.json) {
    process.stdout.write(`${JSON.stringify(toJson(result), null, 2)}\n`);
  } else if (!values.silent) {
    process.stdout.write(renderReport(result, { why: values.why }));
  }

  return result.ok ? 0 : 1;
}

main()
  .then((code) => process.exit(code))
  .catch((err: unknown) => {
    const message = err instanceof Error ? err.message : String(err);
    process.stderr.write(`${pc.red("promptsize:")} ${message}\n`);
    process.exit(2);
  });
