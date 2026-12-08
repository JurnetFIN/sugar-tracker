import { defineConfig, globalIgnores } from "eslint/config";
import { FlatCompat } from "@eslint/eslintrc";
import vueParser from "vue-eslint-parser";
import tsParser from "@typescript-eslint/parser";
const compat = new FlatCompat({ baseDirectory: import.meta.dirname });
export default defineConfig([
  ...compat.extends("next/core-web-vitals", "next/typescript"),
  {
    files: ["**/*.vue"],
    languageOptions: { parser: vueParser, parserOptions: { parser: tsParser, ecmaVersion: "latest", sourceType: "module", extraFileExtensions: [".vue"] } },
    // React hook rules do not apply to Vue setup. The SFC compiler/type check resolves template usages.
    rules: { "react-hooks/rules-of-hooks": "off", "react-hooks/exhaustive-deps": "off", "@typescript-eslint/no-unused-vars": "off" },
  },
  globalIgnores([".next/**", "node_modules/**", "test-results/**", "playwright-report/**", "next-env.d.ts"]),
]);
