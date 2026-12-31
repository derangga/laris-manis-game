import { paraglideVitePlugin } from "@inlang/paraglide-js";
import solid from "@solidjs/vite-plugin";
import { execSync } from "node:child_process";
import { statSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { defineConfig } from "vite";
import { linkPreview } from "./link-preview.ts";
import { loadingScreen } from "./loading-screen.ts";
import { serviceWorker } from "./service-worker.ts";

// Lets a phone reach the server through a Cloudflare tunnel.
const allowedHosts = [".trycloudflare.com"];

// The commit of the build. A shallow checkout has it too, and a copy without git still builds.
function version() {
  try {
    return execSync("git rev-parse --short HEAD", { stdio: "pipe" }).toString().trim();
  } catch {
    return "dev";
  }
}

// The model arrives compressed, so only the size on disk tells how much of it is in.
const villageBytes = statSync(new URL("src/world/village.glb", import.meta.url)).size;

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version()), __VILLAGE_BYTES__: villageBytes },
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
    loadingScreen(),
    serviceWorker(),
  ],
  server: { port: 5173, strictPort: true, allowedHosts },
  preview: { port: 5173, strictPort: true, allowedHosts },
  build: {
    manifest: true,
    // Saves 669 bytes of the first download. On a first visit a screen that loads later may need one
    // more round trip. After that the service worker has every file.
    modulePreload: false,
    // The privacy and the about page are pages of the site without the game.
    rolldownOptions: {
      input: ["index.html", "privasi.html", "tentang.html"].map((page) =>
        fileURLToPath(new URL(page, import.meta.url)),
      ),
    },
  },
});
