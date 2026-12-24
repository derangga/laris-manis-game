// Built into /sw.js. No skipWaiting and no clients.claim: an open page keeps its own version.
import { answerFor } from "./answer";

declare const __FILES__: Array<[path: string, integrity: string]>;
declare const __CACHE__: string;
declare const __PREFIX__: string;
declare const registration: ServiceWorkerRegistration;

// The worker types clash with the DOM types of the game, so only what is used is written here.
type Waits = Event & { waitUntil(done: Promise<unknown>): void };
type Fetches = Event & { request: Request; respondWith(answer: Promise<Response>): void };
declare function addEventListener(type: "install" | "activate", on: (event: Waits) => void): void;
declare function addEventListener(type: "fetch", on: (event: Fetches) => void): void;

const list = __FILES__;
const files = new Set(list.map(([path]) => path));
const requests = () =>
  list.map(([path, integrity]) => new Request(path, { cache: "reload", integrity }));

addEventListener("install", (event) => {
  // addAll keeps all or nothing. "reload" skips the HTTP cache, and integrity refuses any file
  // that is not the one of this build, an error page too.
  event.waitUntil(caches.open(__CACHE__).then((cache) => cache.addAll(requests())));
});

addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((names) => {
      // A newer worker may be filling its own cache right now. It cleans up when it takes over.
      if (registration.installing) {
        return;
      }
      const old = names.filter((name) => name.startsWith(__PREFIX__) && name !== __CACHE__);
      return Promise.all(old.map((name) => caches.delete(name)));
    }),
  );
});

addEventListener("fetch", (event) => {
  const { request } = event;
  const path = answerFor(request, location.origin, files);
  if (!path) {
    return;
  }
  event.respondWith(
    caches
      .open(__CACHE__)
      // The server's Vary header must not hide a file from a module script.
      .then((cache) => cache.match(path, { ignoreVary: true }))
      .then(
        (cached) => cached ?? fetch(request),
        () => fetch(request),
      ),
  );
});
