import { paraglideVitePlugin } from "@inlang/paraglide-js";
import solid from "@solidjs/vite-plugin";
import { execSync } from "node:child_process";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import { linkPreview } from "./link-preview.ts";
import { loadingScreen } from "./loading-screen.ts";
import manifest from "./package.json" with { type: "json" };
import { serviceWorker } from "./service-worker.ts";

// Lets a phone reach the server through a Cloudflare tunnel.
const allowedHosts = [".trycloudflare.com"];

// Under `alchemy dev` the Worker listens apart, and the browser still sees one address. The host
// stays as the browser sent it, so the Worker's own address is the page's.
const proxy = {
  "^/(api|auth)/": { target: `http://localhost:${process.env.WORKER_PORT ?? 1337}` },
};

// An empty page for an unknown address. Without it Cloudflare would run the Worker to answer one. It is
// listed after the service worker, so that no phone downloads it.
const notFoundPage = (): Plugin => ({
  name: "not-found-page",
  enforce: "post",
  generateBundle: {
    order: "post",
    handler() {
      this.emitFile({ type: "asset", fileName: "404.html", source: "" });
    },
  },
});

// The commit of the build. A shallow checkout has it too, and a copy without git still builds.
function commit() {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: "pipe" }).toString().trim();
  } catch {
    return "dev";
  }
}

// Two deploys may have the same version, so the page says its commit where no player sees it.
const buildTag = (): Plugin => ({
  name: "build-tag",
  transformIndexHtml: () => [
    { tag: "meta", attrs: { name: "build", content: commit() }, injectTo: "head" },
  ],
});

// The model arrives compressed, so only the size on disk tells how much of it is in.
const villageBytes = statSync(new URL("src/world/village.glb", import.meta.url)).size;

export default defineConfig({
  define: { __VERSION__: JSON.stringify(manifest.version), __VILLAGE_BYTES__: villageBytes },
  plugins: [
    // Same options as the "messages" script, which typecheck and test run.
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      strategy: ["baseLocale"],
      emitTsDeclarations: true,
    }),
    solid(),
    linkPreview(),
    buildTag(),
    loadingScreen(),
    serviceWorker(),
    notFoundPage(),
  ],
  // `preview` takes the proxy over from here.
  server: { port: 5173, strictPort: true, allowedHosts, proxy },
  preview: { port: 5173, strictPort: true, allowedHosts },
  build: {
    manifest: true,
    // Saves 669 bytes of the first download. On a first visit a screen that loads later may need one
    // more round trip. After that the service worker has every file.
    modulePreload: false,
    // The privacy, terms and about pages are pages of the site without the game.
    rolldownOptions: {
      input: ["index.html", "privasi.html", "tentang.html", "ketentuan.html"].map((page) =>
        fileURLToPath(new URL(page, import.meta.url)),
      ),
    },
  },
});
