import { build } from "vite";
import { spawn } from "node:child_process";
import path from "node:path";
await build();
const watcher = await build({ build: { watch: {} } });
const server = spawn(process.execPath, [path.resolve("node_modules/next/dist/bin/next"), "dev", "--hostname", "127.0.0.1", ...process.argv.slice(2)], {
  stdio: "inherit", env: { ...process.env, NODE_ENV: "development" },
});
async function close() { server.kill(); if ("close" in watcher) await watcher.close(); }
process.on("SIGINT", close); process.on("SIGTERM", close);
server.on("exit", async code => { if ("close" in watcher) await watcher.close(); process.exitCode = code ?? 1; });
