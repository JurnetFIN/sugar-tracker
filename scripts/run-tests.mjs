import { mkdirSync } from "node:fs";
import { spawnSync } from "node:child_process";
import path from "node:path";

// Some Windows sandboxes cannot atomically rename files in the OS temporary directory.
// Keep test-runner temporary files in the writable, ignored project directory instead.
const root = path.resolve(import.meta.dirname, "..");
const temporary = path.join(root, ".local", "test-temp");
mkdirSync(temporary, { recursive: true });
const result = spawnSync(process.execPath, [path.join(root, "node_modules", "vitest", "vitest.mjs"), "run", ...process.argv.slice(2)], {
  cwd: root,
  stdio: "inherit",
  env: { ...process.env, TEMP: temporary, TMP: temporary, TMPDIR: temporary },
});
process.exitCode = result.status ?? 1;
