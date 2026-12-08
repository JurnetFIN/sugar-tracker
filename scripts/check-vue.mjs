import { readdir, readFile, mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { parse, compileScript } from "@vue/compiler-sfc";
import ts from "typescript";
import { existsSync, readFileSync } from "node:fs";
const root = process.cwd(), output = path.join(root, ".local", "vue-typecheck");
async function walk(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  return (await Promise.all(entries.map(e => e.isDirectory() ? walk(path.join(directory, e.name)) : path.join(directory, e.name)))).flat();
}
const files = (await walk(path.join(root, "frontend"))).filter(file => file.endsWith(".vue"));
const generated = [];
for (const filename of files) {
  const { descriptor, errors } = parse(await readFile(filename, "utf8"), { filename });
  if (errors.length) throw errors[0];
  const compiled = compileScript(descriptor, { id: filename, inlineTemplate: true,
    fs: { fileExists: existsSync, readFile: file => readFileSync(file, "utf8") } });
  const destination = path.join(output, path.relative(root, filename) + ".ts");
  await mkdir(path.dirname(destination), { recursive: true }); await writeFile(destination, compiled.content);
  generated.push(destination);
}
const config = ts.readConfigFile(path.join(root, "tsconfig.json"), ts.sys.readFile);
const parsed = ts.parseJsonConfigFileContent(config.config, ts.sys, root);
const program = ts.createProgram([...generated, ...parsed.fileNames], { ...parsed.options, noUnusedLocals: true, incremental: false, rootDirs: [root, output] });
const diagnostics = ts.getPreEmitDiagnostics(program).filter(diagnostic => {
  // defineProps type arguments become runtime declarations; their type-only imports may be erased by Vue.
  if ([6133, 6196].includes(diagnostic.code) && diagnostic.file?.fileName.replaceAll("\\", "/").startsWith(output.replaceAll("\\", "/")) && diagnostic.start !== undefined) {
    const line = diagnostic.file.getLineAndCharacterOfPosition(diagnostic.start).line;
    if (diagnostic.file.text.split("\n")[line].trim().startsWith("import type ")) return false;
  }
  return true;
});
if (diagnostics.length) { console.error(ts.formatDiagnosticsWithColorAndContext(diagnostics, { getCanonicalFileName: p => p, getCurrentDirectory: () => root, getNewLine: () => "\n" })); process.exitCode = 1; }
else console.log(`Vue compiler and TypeScript passed for ${files.length} SFCs. This checks compiled scripts, not full template prop inference.`);
