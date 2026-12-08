import { parse, compileScript } from "@vue/compiler-sfc";
import { transformWithOxc } from "vite";
import { createHash } from "node:crypto";
import { existsSync, readFileSync } from "node:fs";
/** Minimal SFC build adapter: script setup + inline templates; styles live in themes/.
 * Use the standard Vite Vue plugin when available; no custom runtime or template compiler ships to users.
 */
export function vuePlugin() {
  return {
    name: "sugartracker-vue-sfc",
    async transform(source, filename) {
      if (!filename.endsWith(".vue")) return;
      const { descriptor, errors } = parse(source, { filename });
      if (errors.length) throw errors[0];
      if (descriptor.styles.length) throw new Error("Keep application styles in themes/");
      const id = createHash("sha256").update(filename).digest("hex").slice(0, 8);
      const compiled = compileScript(descriptor, { id, inlineTemplate: true,
        fs: { fileExists: existsSync, readFile: file => readFileSync(file, "utf8") } });
      return transformWithOxc(compiled.content, `${filename}.ts`, { sourcemap: true });
    },
  };
}
