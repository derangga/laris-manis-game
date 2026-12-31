// The build of the browser tests on a server of our own. It sends the cache headers of alchemy.run.ts,
// which `vite preview` does not, and it can deploy a new version of the game.
import { createHash } from "node:crypto";
import { readFileSync, statSync } from "node:fs";
import { createServer } from "node:http";
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import { extname, join } from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = fileURLToPath(new URL("../apps/web/dist-e2e", import.meta.url));
const TYPES: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript",
  ".css": "text/css",
  ".webmanifest": "application/manifest+json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".woff2": "font/woff2",
  ".glb": "application/wasm",
};

const hash = (content: string | Buffer) => createHash("sha256").update(content).digest("base64");

export async function deploy() {
  // Served instead of the built files. null is a file that is not there.
  const changed = new Map<string, string | null>();
  // How often the file of each path was sent. A 304 has no file in it.
  const sent = new Map<string, number>();
  // The answers that are held back.
  const held = new Map<string, Promise<void>>();
  let version = 0;

  function read(path: string) {
    const other = changed.get(path);
    if (other !== undefined) {
      return other === null ? undefined : Buffer.from(other);
    }
    const built = join(ROOT, path);
    return statSync(built, { throwIfNoEntry: false })?.isFile() ? readFileSync(built) : undefined;
  }

  // A new version: these files changed, and a sw.js with their hashes and another cache.
  function update(files: Record<string, string> = {}) {
    let worker = String(read("/sw.js"));
    for (const [path, content] of Object.entries(files)) {
      worker = worker.replaceAll(hash(read(path)!), hash(content));
      changed.set(path, content);
    }
    const cache = `laris-${String(++version).padStart(12, "0")}`;
    changed.set("/sw.js", worker.replaceAll(/laris-[0-9a-f]{12}/g, cache));
    return cache;
  }

  async function answer(request: IncomingMessage, response: ServerResponse) {
    const { pathname } = new URL(request.url!, "http://localhost");
    const path = pathname === "/" ? "/index.html" : pathname;
    await held.get(path);
    const file = read(path);
    // A 404 under /assets/ is kept as long, as on Cloudflare.
    response.setHeader(
      "Cache-Control",
      path.startsWith("/assets/")
        ? "public, max-age=31536000, immutable"
        : "public, max-age=0, must-revalidate",
    );
    if (!file) {
      response.writeHead(404).end();
      return;
    }
    const etag = `"${hash(file)}"`;
    response.setHeader("ETag", etag);
    if (request.headers["if-none-match"] === etag) {
      response.writeHead(304).end();
      return;
    }
    sent.set(pathname, (sent.get(pathname) ?? 0) + 1);
    response
      .writeHead(200, { "Content-Type": TYPES[extname(path)] ?? "application/octet-stream" })
      .end(file);
  }

  const server = createServer((request, response) => void answer(request, response));
  await new Promise<void>((resolve) => {
    server.listen(0, "localhost", resolve);
  });

  return {
    url: `http://localhost:${(server.address() as AddressInfo).port}/`,
    sent,
    // Sends this content instead of the built file. null takes the file away, and without content the
    // built one is back.
    serve(path: string, content?: string | null) {
      if (content === undefined) {
        changed.delete(path);
      } else {
        changed.set(path, content);
      }
    },
    // Holds back the answers for this path until the call of what it returns.
    hold(path: string) {
      let release!: () => void;
      held.set(
        path,
        new Promise((resolve) => {
          release = resolve;
        }),
      );
      return release;
    },
    update,
    // A new version in which this file has a new name, as after a change of it, and so has every
    // script that names it. The old ones are gone.
    rename(path: string) {
      let worker = String(read("/sw.js"));
      const scripts = [...worker.matchAll(/["'`](\/assets\/[^"'`]+\.js)["'`]/g)].map((m) => m[1]!);
      const name = (file: string) => file.slice(file.lastIndexOf("/") + 1);
      const renamed = new Set([path]);
      // A Set is walked to its end, with what is added on the way.
      for (const one of renamed) {
        for (const script of scripts) {
          if (String(read(script)).includes(name(one))) {
            renamed.add(script);
          }
        }
      }
      const moved = (file: string) => file.replace(/\.js$/, "-new.js");
      const point = (text: string) =>
        [...renamed].reduce((all, file) => all.replaceAll(name(file), name(moved(file))), text);
      worker = point(worker);
      for (const file of renamed) {
        const content = point(String(read(file)));
        worker = worker.replaceAll(hash(read(file)!), hash(content));
        changed.set(moved(file), content);
        changed.set(file, null);
      }
      changed.set("/sw.js", worker);
      return update({ "/index.html": point(String(read("/index.html"))) });
    },
    close() {
      server.closeAllConnections();
      server.close();
    },
  };
}
