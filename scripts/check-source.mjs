import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import { stripTypeScriptTypes } from "node:module";
import { spawnSync } from "node:child_process";
const root = process.cwd();
async function walk(directory) {
  const result = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = path.join(directory, entry.name);
    if (entry.isDirectory()) result.push(...await walk(file)); else result.push(file);
  }
  return result;
}
const directories = ["app", "frontend", "backend", "themes", "tests", "scripts"];
const files = (await Promise.all(directories.map(directory => walk(path.join(root, directory))))).flat();
files.push(...(await readdir(root)).filter(file => /\.(ts|mjs)$/.test(file)).map(file => path.join(root, file)));
const errors = []; let parsed = 0; let imports = 0; let javascript = 0;
for (const file of files.filter(file => /\.(tsx?|mjs)$/.test(file))) {
  const source = await readFile(file, "utf8");
  if (file.endsWith(".ts") && !file.endsWith(".d.ts")) {
    try { stripTypeScriptTypes(source, { mode: "transform", sourceUrl: file }); parsed++; }
    catch (error) { errors.push(`${file}: ${error.message}`); }
  }
  if (file.endsWith(".mjs")) {
    const check = spawnSync(process.execPath, ["--check", file], { encoding: "utf8" });
    if (check.status !== 0) errors.push(`${file}: ${check.stderr}`); else javascript++;
  }
  const regex = /(?:from\s+|import\s*)["']([^"']+)["']/g;
  for (const match of source.matchAll(regex)) {
    const specifier = match[1];
    if (!specifier.startsWith(".") && !specifier.startsWith("@/")) continue;
    const base = specifier.startsWith("@/") ? path.join(root, specifier.slice(2)) : path.resolve(path.dirname(file), specifier);
    const candidates = [base, ...[".ts", ".tsx", ".mjs", ".json", "/index.ts"].map(suffix => base + suffix)];
    const found = await Promise.all(candidates.map(candidate => stat(candidate).then(value => value.isFile()).catch(() => false)));
    imports++;
    if (!found.some(Boolean)) errors.push(`${file}: unresolved local import ${specifier}`);
  }
}
if (errors.length) { console.error(errors.join("\n")); process.exitCode = 1; }
else console.log(`Source check passed: ${parsed} TypeScript files parsed; ${javascript} JavaScript files parsed; ${imports} local imports resolved. This is not type checking, TSX parsing, linting or a build.`);
