import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join, relative } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";
import type { Plugin } from "vite";

const PREFIX = "laris-";

// Not needed to play: dot files (Vite's manifest too), source maps, licences and pictures for sharing.
// The privacy, terms and about pages too: hosts redirect /privasi.html, so it comes from the network.
const LEFT_OUT =
  /(^|\/)\.|\.(map|txt|xml)$|^link-preview\.|^screenshots\/|^(privasi|tentang|ketentuan)\.html$/;

// Kept once the game asks for them.
const ASKED = /\.glb$|-(walk|large|life|ground)-[\w-]{8}\.webp$/;

// Removes a worker that `bun run preview` left on this port, which would hide the dev server.
const REMOVER = `addEventListener("install", () => skipWaiting());
addEventListener("activate", (event) => event.waitUntil(
  caches.keys()
    .then((names) => Promise.all(names.filter((n) => n.startsWith("${PREFIX}")).map((n) => caches.delete(n))))
    .then(() => registration.unregister())
));
`;

// The set of a later world, which the game loads with import(). And the account, which brings Effect
// and the contract: a guest downloads nothing of either before a tap on Masuk or Untuk orang tua
// (system design, section 5). It is kept like a world, once it is asked for.
const WORLD = /\/src\/(?:world\/(\w+)|(account)\/(?:app|AccountCard))\.tsx?$/;

// A people file whose places its name does not say.
const PLACES = new Map([
  [
    "assets/branch-people.glb",
    ["bandung", "yogya", "bali", "jakarta"].map((city) => `assets/${city}.glb`),
  ],
]);

type Chunk = {
  fileName: string;
  facadeModuleId: string | null;
  isEntry: boolean;
  isDynamicEntry: boolean;
  imports: ReadonlyArray<string>;
  dynamicImports: ReadonlyArray<string>;
  // Vite's list of the pictures and other files that the chunk asks for.
  viteMetadata?: { importedAssets: ReadonlySet<string> } | undefined;
};

// The chunks that are reached only through the set of a later world, and the pictures that only
// those chunks ask for, each with those worlds.
export function laterWorlds(chunks: ReadonlyArray<Chunk>) {
  const byName = new Map(chunks.map((chunk) => [chunk.fileName, chunk]));
  const sets = new Map(
    chunks.flatMap((chunk): Array<[string, string]> => {
      const found = chunk.isDynamicEntry ? WORLD.exec(chunk.facadeModuleId ?? "") : null;
      const world = found?.[1] ?? found?.[2];
      return world ? [[chunk.fileName, world]] : [];
    }),
  );
  // Everything `name` leads to, without going into a later world's set.
  const reach = (name: string, seen: Set<string>) => {
    const chunk = byName.get(name);
    if (!chunk || seen.has(name)) {
      return seen;
    }
    seen.add(name);
    for (const next of [...chunk.imports, ...chunk.dynamicImports]) {
      if (!sets.has(next)) {
        reach(next, seen);
      }
    }
    return seen;
  };
  const first = new Set<string>();
  for (const chunk of chunks) {
    if (chunk.isEntry) {
      reach(chunk.fileName, first);
    }
  }
  const later = new Map<string, Array<string>>();
  for (const [name, world] of sets) {
    for (const file of reach(name, new Set())) {
      if (!first.has(file)) {
        later.set(file, [...(later.get(file) ?? []), world]);
      }
    }
  }
  const assetsOf = (name: string) => byName.get(name)?.viteMetadata?.importedAssets ?? [];
  const inFirst = new Set(
    chunks.flatMap(({ fileName }) => (later.has(fileName) ? [] : [...assetsOf(fileName)])),
  );
  for (const [file, worlds] of later) {
    for (const asset of assetsOf(file)) {
      if (!inFirst.has(asset)) {
        later.set(asset, [...new Set([...(later.get(asset) ?? []), ...worlds])]);
      }
    }
  }
  return later;
}

const byPath = ([a]: [string, ...Array<unknown>], [b]: [string, ...Array<unknown>]) =>
  a < b ? -1 : 1;

// Every file the worker keeps, with the hash the browser checks it against: the ones it keeps from
// the first visit, and the ones of later worlds and the 3D models, which it keeps once they are asked
// for.
export function precache(
  files: Iterable<[name: string, content: string | Uint8Array]>,
  later: ReadonlyMap<string, Array<string>> = new Map(),
) {
  const first: Array<[path: string, integrity: string]> = [];
  const rest: Array<[path: string, integrity: string, worlds: Array<string>]> = [];
  for (const [name, content] of files) {
    if (LEFT_OUT.test(name)) {
      continue;
    }
    // Some hosts redirect /index.html, and a redirected response cannot answer a navigation.
    const path = name === "index.html" ? "/" : `/${name}`;
    const integrity = `sha256-${createHash("sha256").update(content).digest("base64")}`;
    // A model is not for a phone without 3D, a sharp floor is for one size of screen, a large map is
    // not for a phone, a player has one of the two children who walk, and the moving things of a map
    // are for who looks at it move. Each counts as a world of its own, by its name without the hash,
    // so a player who has it gets the new one at an update.
    const model = ASKED.test(name) ? name.replace(/-[\w-]{8}(?=\.\w+$)/, "") : undefined;
    // A stage needs a place's people with it, so an update brings them to all who have the place. Its
    // own name is first: the worker marks that one.
    const places = model?.endsWith("-people.glb")
      ? (PLACES.get(model) ?? [model.replace("-people", "")])
      : [];
    const worlds = model ? [model, ...places] : later.get(name);
    if (worlds) {
      rest.push([path, integrity, worlds]);
    } else {
      first.push([path, integrity]);
    }
  }
  return [first.toSorted(byPath), rest.toSorted(byPath)] as const;
}

async function workerCode([first, later]: ReturnType<typeof precache>) {
  const version = createHash("sha256")
    .update(JSON.stringify([first, later]))
    .digest("hex")
    .slice(0, 12);
  const result = await build({
    configFile: false,
    publicDir: false,
    logLevel: "warn",
    define: {
      __FILES__: JSON.stringify(first),
      __LATER__: JSON.stringify(later),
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
          const chunks = Object.values(bundle).filter((file) => file.type === "chunk");
          source = await workerCode(precache([...built, ...copied], laterWorlds(chunks)));
        }
        this.emitFile({ type: "asset", fileName: "sw.js", source });
      },
    },
  };
}
