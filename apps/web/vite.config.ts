import solid from "@solidjs/vite-plugin";
import { defineConfig } from "vite";

// Lets a phone reach the server through a Cloudflare tunnel.
const allowedHosts = [".trycloudflare.com"];

export default defineConfig({
  plugins: [solid()],
  server: { port: 5173, strictPort: true, allowedHosts },
  preview: { port: 5173, strictPort: true, allowedHosts },
  build: { manifest: true },
});
