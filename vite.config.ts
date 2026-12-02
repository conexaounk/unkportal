// @lovable.dev/vite-tanstack-config already includes the following — do NOT add them manually
// or the app will break with duplicate plugins:
//   - TanStack devtools (dev-only, first), tanstackStart, viteReact, tailwindcss, tsConfigPaths,
//     nitro (build-only using cloudflare as a default target), VITE_* env injection, @ path alias,
//     React/TanStack dedupe, error logger plugins, and sandbox detection (port/host/strictPort).
// Never set ssr.external or resolve.external: the Worker has no runtime module resolution, so
// the build fails. Never add compression (compressPublicAssets, vite-plugin-compression):
// hosting already compresses at the edge.
// You can pass additional config via defineConfig({ vite: { ... }, etc... }) if needed.
import { defineConfig } from "@lovable.dev/vite-tanstack-config";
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

export default defineConfig({
  vite: {
    server: {
      allowedHosts: ["preview.sejaunk.app"],
    },
  },
  plugins: [
    VitePWA({
      registerType: "autoUpdate",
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
        navigateFallback: "/",
        cleanupOutdatedCaches: true,
        clientsClaim: true,
        skipWaiting: true,
      },
      devOptions: {
        enabled: false,
      },
    }),
    copyPwaBuildFiles,
  ],
  tanstackStart: {
    // Redirect TanStack Start's bundled server entry to src/server.ts (our SSR error wrapper).
    // nitro/vite builds from this
    server: { entry: "server" },
  },
});
