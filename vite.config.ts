import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";
import tsconfigPaths from "vite-tsconfig-paths";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import { nitro } from "nitro/vite";
import { VitePWA } from "vite-plugin-pwa";
import { copyFile, mkdir, readdir } from "node:fs/promises";
import path from "node:path";
import type { Plugin } from "vite";

let sourceDir = path.resolve("dist");
let publicDir = path.resolve(".output/public");

const copyPwaBuildFiles: Plugin = {
  name: "copy-pwa-build-files",
  apply: "build" as const,
  configResolved(config) {
    sourceDir = path.resolve(config.root, config.build.outDir);
    publicDir = path.resolve(
      config.root,
      config.environments?.client?.build.outDir ?? ".output/public",
    );
  },
  closeBundle: {
    order: "post" as const,
    async handler(error?: Error) {
      if (error || sourceDir === publicDir) return;

      await mkdir(publicDir, { recursive: true });
      for (const file of await readdir(sourceDir)) {
        if (file === "sw.js" || file.startsWith("workbox-")) {
          await copyFile(path.join(sourceDir, file), path.join(publicDir, file));
        }
      }
    },
  },
};

export default defineConfig(({ command }) => ({
  server: { port: 3000, strictPort: true, allowedHosts: ["preview.sejaunk.app"] },
  css: { transformer: "lightningcss" },
  resolve: {
    dedupe: [
      "react",
      "react-dom",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
      "@tanstack/react-query",
      "@tanstack/query-core",
    ],
  },
  optimizeDeps: {
    include: [
      "react",
      "react-dom",
      "react-dom/client",
      "react/jsx-runtime",
      "react/jsx-dev-runtime",
    ],
  },
  plugins: [
    tailwindcss(),
    tsconfigPaths({ projects: ["./tsconfig.json"] }),
    tanstackStart({
      server: { entry: "server" },
      importProtection: {
        behavior: "error",
        client: { files: ["**/server/**"], specifiers: ["server-only"] },
      },
    }),
    ...(command === "build"
      ? [nitro({ preset: "cloudflare-module", cloudflare: { nodeCompat: true } })]
      : []),
    react(),
    VitePWA({
      registerType: "prompt",
      injectRegister: "auto",
      includeAssets: ["favicon.ico", "icon-192.png", "icon-512.png"],
      manifest: {
        id: "https://sejaunk.app/",
        name: "UNK Portal",
        short_name: "UNK",
        description: "Portal da UNK Music",
        lang: "pt-BR",
        start_url: "https://sejaunk.app/",
        scope: "https://sejaunk.app/",
        display: "standalone",
        orientation: "portrait-primary",
        theme_color: "#09090b",
        background_color: "#09090b",
        icons: [
          {
            src: "https://sejaunk.app/icon-192.png",
            sizes: "192x192",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "https://sejaunk.app/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any",
          },
          {
            src: "https://sejaunk.app/icon-512.png",
            sizes: "512x512",
            type: "image/png",
            purpose: "any maskable",
          },
        ],
      },
      workbox: {
        globDirectory: path.resolve(".output/public"),
        navigateFallback: null,
        globIgnores: ["**/sw.js", "**/workbox-*.js"],
        cleanupOutdatedCaches: true,
        clientsClaim: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
    copyPwaBuildFiles,
  ],
}));
