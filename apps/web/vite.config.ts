import { paraglideVitePlugin } from "@inlang/paraglide-js";
import solid from "@solidjs/vite-plugin";
import { execSync } from "node:child_process";
import { defineConfig } from "vite";
import { linkPreview } from "./link-preview";
import { serviceWorker } from "./service-worker";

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

export default defineConfig({
  define: { __VERSION__: JSON.stringify(version()) },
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
    serviceWorker(),
  ],
  server: { port: 5173, strictPort: true, allowedHosts },
  preview: { port: 5173, strictPort: true, allowedHosts },
  build: { manifest: true },
});
