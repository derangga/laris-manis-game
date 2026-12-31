// Built into /sw.js. An open page keeps its own version: skipWaiting only when the page asks for it,
// from the no-internet card. It then reloads, unless the child tapped something else meanwhile.
import { answerFor } from "./answer";

declare const __FILES__: Array<[path: string, integrity: string]>;
// The files of later worlds, kept only once a world is asked for.
declare const __LATER__: Array<[path: string, integrity: string, worlds: Array<string>]>;
declare const __CACHE__: string;
declare const __PREFIX__: string;
declare const registration: ServiceWorkerRegistration;
declare function skipWaiting(): Promise<void>;
declare const clients: {
  claim(): Promise<void>;
  matchAll(options: { type: "window"; includeUncontrolled: boolean }): Promise<Array<unknown>>;
};

// The worker types clash with the DOM types of the game, so only what is used is written here.
type Waits = Event & { waitUntil(done: Promise<unknown>): void };
type Fetches = Waits & { request: Request; respondWith(answer: Promise<Response>): void };
declare function addEventListener(type: "install" | "activate", on: (event: Waits) => void): void;
declare function addEventListener(type: "fetch", on: (event: Fetches) => void): void;
declare function addEventListener(
  type: "message",
  on: (event: Waits & { data: string }) => void,
): void;

// Vite writes a whole list wherever its name stands, so each name stands only here.
const FILES = __FILES__;
const LATER = __LATER__;
type Listed = ReadonlyArray<readonly [path: string, integrity: string, worlds?: Array<string>]>;

const files = new Set([...FILES, ...LATER].map(([path]) => path));
const later = new Map(LATER.map(([path, integrity, worlds]) => [path, { integrity, worlds }]));
// The world that a file belongs to alone. A file that worlds share does not say which one was opened,
// but a model names its own world first.
const worldOf = (path: string) => {
  const worlds = later.get(path)?.worlds ?? [];
  return worlds.length === 1 || path.endsWith(".glb") ? worlds[0] : undefined;
};

// "reload" skips the HTTP cache, and integrity refuses any file that is not the one of this build,
// an error page too.
const fresh = (path: string, integrity: string) =>
  new Request(path, { cache: "reload", integrity });
// The page may have downloaded it already. The browser's copy will do, if it is the right file.
const download = (path: string, integrity: string) =>
  fetch(new Request(path, { integrity })).catch(() => fetch(fresh(path, integrity)));

// Kept in a cache to say that the player has this world.
const marker = (world: string) => `/__world/${world}`;
const mark = (cache: Cache, worlds: ReadonlyArray<string>) =>
  Promise.all(worlds.map((world) => cache.put(marker(world), new Response())));

// The later worlds the player has, in this version or an older one, and their files.
async function had() {
  const all = [...new Set(LATER.flatMap(([, , worlds]) => worlds))];
  const found = await Promise.all(all.map((world) => caches.match(marker(world))));
  const worlds = all.filter((_, i) => found[i]);
  const theirs = LATER.filter(([, , of]) => of.some((world) => worlds.includes(world)));
  return { worlds, theirs };
}

// True when the cache has the file without the network. Names under /assets/ hold a hash of the
// content, so a file of that name in an older cache is the same file, and is copied.
async function copied(cache: Cache, path: string) {
  if (await cache.match(path, { ignoreVary: true })) {
    return true;
  }
  const copy = path.startsWith("/assets/")
    ? await caches.match(path, { ignoreVary: true })
    : undefined;
  if (copy) {
    await cache.put(path, copy);
  }
  return Boolean(copy);
}

// Every file is tried, so that the next try has less to do, and one that is missing fails the list.
async function keep(cache: Cache, list: Listed) {
  const tried = await Promise.allSettled(
    list.map(async ([path, integrity]) => {
      if (await copied(cache, path)) {
        return;
      }
      const response = await download(path, integrity);
      if (!response.ok) {
        throw new Error(path);
      }
      await cache.put(path, response);
    }),
  );
  const failed = tried.find((one) => one.status === "rejected");
  if (failed) {
    throw failed.reason;
  }
}

async function install() {
  const { worlds, theirs } = await had();
  const cache = await caches.open(__CACHE__);
  await keep(cache, [...FILES, ...theirs]);
  // Only after every file is in, so an update never leaves half a world and calls it done.
  await mark(cache, worlds);
}

// A world first opened under an older version, after this one was installed: its files that an older
// cache has too are copied, and what is left to fetch is returned.
async function copyOver() {
  const { worlds, theirs } = await had();
  const cache = await caches.open(__CACHE__);
  await mark(cache, worlds);
  const left = await Promise.all(
    theirs.map(async (file) => ((await copied(cache, file[0])) ? [] : [file])),
  );
  return left.flat();
}

// shortcut: internet lost in the seconds before this fetch, with a changed file, leaves the world
// missing offline until it is opened online again.
const fetchLeft = async (left: Listed) => keep(await caches.open(__CACHE__), left).catch(() => {});

// Install, activate and the copying run one at a time, so that none reads or deletes a cache that
// another is still filling or copying from.
let last: Promise<unknown> = Promise.resolve();
function inTurn<T>(job: () => Promise<T>) {
  const done = last.then(job);
  last = done.catch(() => {});
  return done;
}

async function activate() {
  const names = await caches.keys();
  const old = names.filter((name) => name.startsWith(__PREFIX__) && name !== __CACHE__);
  // Not waited for: the game opens only after this, and a connection may hang.
  void fetchLeft(await copyOver());
  // A newer version may be filling its cache or be ready. It cleans up when it takes over.
  if (!registration.installing && !registration.waiting) {
    await Promise.all(old.map((name) => caches.delete(name)));
  }
  // On the first visit no other version exists. Taking over the page at once keeps a world that is
  // opened during that visit.
  if (old.length === 0) {
    await clients.claim();
  }
}

// A second open page would lose the files of its version, so then this one goes on waiting.
async function takeOver() {
  const pages = await clients.matchAll({ type: "window", includeUncontrolled: true });
  if (pages.length === 1) {
    await skipWaiting();
  }
}

addEventListener("install", (event) => event.waitUntil(inTurn(install)));
addEventListener("activate", (event) => event.waitUntil(inTurn(activate)));

addEventListener("message", (event) => {
  if (event.data === "take over") {
    event.waitUntil(takeOver());
  } else if (event.data === "catch up") {
    event.waitUntil(inTurn(copyOver).then(fetchLeft));
  }
});

async function answer(request: Request, path: string) {
  const world = later.get(path);
  try {
    const cache = await caches.open(__CACHE__);
    // The server's Vary header must not hide a file from a module script.
    const cached = await cache.match(path, { ignoreVary: true });
    if (cached) {
      return cached;
    }
    if (world) {
      const response = await download(path, world.integrity);
      if (response.ok) {
        // A full storage still gives the player the file.
        const own = worldOf(path);
        await Promise.all([cache.put(path, response.clone()), mark(cache, own ? [own] : [])]).catch(
          () => {},
        );
        // A newer version that is already in fetches this world too, while there is internet.
        registration.installing?.postMessage("catch up");
        registration.waiting?.postMessage("catch up");
      }
      return response;
    }
  } catch {
    // No storage, or no internet: the network decides.
  }
  return fetch(world ? fresh(path, world.integrity) : request);
}

// The rest of a world that the player opens, such as the scenes it shows later, for playing offline.
// After what the game asks for by itself. A worker that is stopped before tries again when it runs.
// A newer version fetches the world itself, and takes over only once this wait is over.
const REST_MS = 5000;
const filled = new Set<string>();
const newer = () => registration.installing ?? registration.waiting;
async function fillUp(path: string) {
  const world = worldOf(path);
  if (!world || filled.has(world) || newer()) {
    return;
  }
  filled.add(world);
  await new Promise((resolve) => {
    setTimeout(resolve, REST_MS);
    registration.addEventListener("updatefound", resolve, { once: true });
  });
  if (!newer()) {
    await fetchLeft(await inTurn(copyOver));
  }
}

addEventListener("fetch", (event) => {
  const { request } = event;
  const path = answerFor(request, location.origin, files);
  if (path) {
    const answered = answer(request, path);
    event.respondWith(answered);
    // Once the file is in, so that its world is marked.
    event.waitUntil(answered.then(() => fillUp(path)).catch(() => {}));
  }
});
