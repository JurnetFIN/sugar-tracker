import { defineConfig } from "vite";
import { vuePlugin } from "./scripts/vue-plugin.mjs";
export default defineConfig({
  plugins: [vuePlugin()], base: "/client/", publicDir: false,
  define: { __VUE_OPTIONS_API__: true, __VUE_PROD_DEVTOOLS__: false, __VUE_PROD_HYDRATION_MISMATCH_DETAILS__: false,
    __VUE_I18N_FULL_INSTALL__: true, __VUE_I18N_LEGACY_API__: false, __INTLIFY_PROD_DEVTOOLS__: false },
  build: { outDir: "public/client", emptyOutDir: true, cssCodeSplit: false,
    rollupOptions: { input: "frontend/main.ts", preserveEntrySignatures: "exports-only", output: { entryFileNames: "app.js", assetFileNames: asset => asset.names?.some(name => name.endsWith(".css")) ? "app.css" : "assets/[name]-[hash][extname]", chunkFileNames: "assets/[name]-[hash].js" } } },
});
