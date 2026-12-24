import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import type { Plugin } from "vite";

const PREFIX = "laris-";

// Not needed to play: dot files (Vite's manifest too), source maps, licences and pictures for sharing.
// The privacy page too: hosts redirect /privasi.html, so it always comes from the network.
const LEFT_OUT = /(^|\/)\.|\.(map|txt)$|^link-preview\.png$|^screenshots\/|^privasi\.html$/;

// Removes a worker that `bun run preview` left on this port, which would hide the dev server.
const REMOVER = `addEventListener("install", () => skipWaiting());
addEventListener("activate", (event) => event.waitUntil(
  caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith("${PREFIX}")).map((n) => caches.delete(n))))
    .then(() => registration.unregister())
));
`;

// Every file the worker keeps, with the hash the browser checks it against.
// shortcut: keeps every file of the build. From World 2 on, a world is kept when it is first opened.
export function precache(files: Iterable<[name: string, content: string | Uint8Array]>) {
  return [...files]
    .flatMap(([name, content]): Array<[string, string]> => {
      if (LEFT_OUT.test(name)) {
        return [];
      }
      // Some hosts redirect /index.html, and a redirected response cannot answer a navigation.
      const path = name === "index.html" ? "/" : `/${name}`;
      return [[path, `sha256-${createHash("sha256").update(content).digest("base64")}`]];
    })
    .sort(([a], [b]) => (a < b ? -1 : 1));
}

async function workerCode(files: Array<[string, string]>) {
  const version = createHash("sha256").update(JSON.stringify(files)).digest("hex").slice(0, 12);
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    define: {
      __FILES__: JSON.stringify(files),
      __CACHE__: JSON.stringify(PREFIX + version),
      __PREFIX__: JSON.stringify(PREFIX),
    },
    build: {
      write: false,
      rolldownOptions: {
        input: fileURLToPath(new URL("service-worker/worker.ts", import.meta.url)),
        output: { format: "iife" },
      },
    },
  });
  const built = Array.isArray(result) ? result[0] : result;
  if (!built || !("output" in built)) {
    throw new Error("No worker was built");
  }
  return built.output[0].code;
}

// Emits /sw.js. Only a production build gets the real worker.
export function serviceWorker(): Plugin {
  let publicDir: string;
  let production: boolean;
  return {
    name: "service-worker",
    enforce: "post",
    configResolved(config) {
      publicDir = config.publicDir;
      production = config.mode === "production";
    },
    configureServer(server) {
      server.middlewares.use("/sw.js", (_request, response) => {
        response.setHeader("Content-Type", "text/javascript");
        response.end(REMOVER);
      });
    },
    generateBundle: {
      // After index.html is in the bundle.
      order: "post",
      async handler(_options, bundle) {
        let source = REMOVER;
        if (production) {
          const built = Object.values(bundle).map((file): [string, string | Uint8Array] => [
            file.fileName,
            file.type === "chunk" ? file.code : file.source,
          ]);
          const copied = publicDir
            ? readdirSync(publicDir, { recursive: true, withFileTypes: true })
                .filter((entry) => entry.isFile())
                .map((entry): [string, Uint8Array] => {
                  const path = join(entry.parentPath, entry.name);
                  return [relative(publicDir, path), readFileSync(path)];
                })
            : [];
          source = await workerCode(precache([...built, ...copied]));
        }
        this.emitFile({ type: "asset", fileName: "sw.js", source });
      },
    },
  };
}
