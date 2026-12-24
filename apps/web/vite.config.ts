import { paraglideVitePlugin } from "@inlang/paraglide-js";
import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

// Lets a phone reach the server through a Cloudflare tunnel.
const allowedHosts = [".trycloudflare.com"];

export default defineConfig({
  plugins: [
    // Same options as the "messages" script, which typecheck and test run.
    paraglideVitePlugin({
      project: "./project.inlang",
      outdir: "./src/paraglide",
      strategy: ["baseLocale"],
      emitTsDeclarations: true,
    }),
    solid(),
  ],
  server: { port: 5173, strictPort: true, allowedHosts },
  preview: { port: 5173, strictPort: true, allowedHosts },
  build: { manifest: true },
});
