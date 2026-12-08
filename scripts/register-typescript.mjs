import { registerHooks } from "node:module";
import { existsSync, statSync } from "node:fs";
import { fileURLToPath } from "node:url";
// Node's native TypeScript runner for dependency-free calculation and statistics checks.
registerHooks({ resolve(specifier, context, nextResolve) {
  if (specifier.startsWith(".") && context.parentURL) {
    const base = new URL(specifier, context.parentURL);
    for (const suffix of [".ts", "/index.ts"]) {
      const candidate = new URL(base.href + suffix);
      if (existsSync(fileURLToPath(candidate)) && statSync(fileURLToPath(candidate)).isFile())
        return nextResolve(candidate.href, context);
    }
  }
  return nextResolve(specifier, context);
} });
