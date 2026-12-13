import { tanstackRouter } from '@tanstack/router-plugin/vite'
import { redact } from '@tanstack/redact/vite'
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig } from "vite"
import process from "node:process"
import { readFileSync, readdirSync } from "node:fs"

const host = process.env.TAURI_DEV_HOST
export default defineConfig(({ command }) => ({
  resolve: {
    tsconfigPaths: true,
    // Serve source during development so rebuilding the kernel cannot remove
    // chunks that the open desktop window still needs.
    alias: command === "serve" ? {
      "@notables/kernel/document": new URL("../packages/kernel/src/features/document/index.ts", import.meta.url).pathname,
      "@notables/kernel/components/icon-button": new URL("../packages/kernel/src/components/icon-button.tsx", import.meta.url).pathname,
      "@notables/kernel/components/floating-surface": new URL("../packages/kernel/src/components/floating-surface.tsx", import.meta.url).pathname,
      "@notables/kernel/utils/sheet": new URL("../packages/kernel/src/utils/sheet.ts", import.meta.url).pathname,
      "@notables/kernel/utils/tag-hue": new URL("../packages/kernel/src/utils/tag-hue.ts", import.meta.url).pathname,
    } : undefined,
    dedupe: ["react", "react-dom"],
  },
  plugins: [
    {
      name: "pdf-local-assets",
      generateBundle() {
        for (const directory of ["cmaps", "standard_fonts", "wasm", "iccs"]) {
          const base = new URL(`./node_modules/pdfjs-dist/${directory}/`, import.meta.url);
          for (const file of readdirSync(base)) {
            if (file.endsWith(".map") || file === "LICENSE") continue;
            this.emitFile({ type: "asset", fileName: `pdf/${directory}/${file}`, source: readFileSync(new URL(file, base)) });
          }
        }
      },
    },
    tailwindcss(),
    tanstackRouter({
      target: 'react',
      autoCodeSplitting: true,
    }),
    react(),
    redact()
  ],
  clearScreen: false,
  server: {
    port: 1420,
    strictPort: true,
    host: host || false,
    hmr: host
      ? {
        protocol: "ws",
        host,
        port: 1421,
      }
      : undefined,
    watch: {
      ignored: ["**/src-tauri/**"],
    },
  },
}));
