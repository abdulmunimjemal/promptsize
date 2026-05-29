import { defineConfig } from "tsup";

export default defineConfig([
  // Library + CLI: ESM, types, dependencies kept external (installed via npm).
  {
    entry: ["src/index.ts", "src/cli.ts"],
    format: ["esm"],
    target: "node18",
    dts: true,
    clean: true,
    sourcemap: true,
    splitting: false,
  },
  // GitHub Action: a single self-contained file with every dependency inlined,
  // so it runs on a node20 runner with no install step. Committed to the repo.
  {
    entry: { index: "src/action.ts" },
    outDir: "action",
    format: ["esm"],
    target: "node20",
    dts: false,
    clean: false,
    sourcemap: false,
    splitting: false,
    minify: true,
    noExternal: [/.*/],
  },
]);
