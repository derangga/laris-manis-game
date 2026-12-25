import { expect, test } from "bun:test";
import { laterWorlds, precache } from "./service-worker";
import { answerFor } from "./service-worker/answer";

const origin = "https://warung.test";
const files = new Set(["/", "/assets/index-abc.js", "/manifest.webmanifest"]);
const ask = (path: string, mode = "cors", method = "GET") =>
  answerFor({ url: new URL(path, origin).href, mode, method }, origin, files);

test("a cached file and the game page are answered", () => {
  expect(ask("/assets/index-abc.js")).toBe("/assets/index-abc.js");
  expect(ask("/", "navigate")).toBe("/");
  expect(ask("/?playtest=1", "navigate")).toBe("/");
  expect(ask("/index.html", "navigate")).toBe("/");
});

test("the server, other origins and other methods are left alone", () => {
  for (const path of ["/api/me", "/api", "/auth/google/start", "/ws", "/ws?room=ABC234"]) {
    for (const mode of ["cors", "navigate"]) {
      expect(ask(path, mode)).toBeUndefined();
    }
  }
  expect(ask("https://other.test/assets/index-abc.js")).toBeUndefined();
  expect(ask("/", "cors", "POST")).toBeUndefined();
  expect(ask("/assets/index-abc.js", "cors", "HEAD")).toBeUndefined();
});

test("another page is not the game", () => {
  for (const path of ["/privasi", "/gabung/ABC234", "/manifest.webmanifest"]) {
    expect(ask(path, "navigate")).toBeUndefined();
  }
  expect(ask("/assets/index-old.js")).toBeUndefined();
});

test("the list has what the game needs, and changes with the content", () => {
  const [list, later] = precache(
    [
      "index.html",
      "assets/a.js",
      "assets/a.js.map",
      ".vite/manifest.json",
      ".DS_Store",
      "fonts/OFL.txt",
      "fonts/a.woff2",
      "link-preview.png",
      "privasi.html",
    ].map((name) => [name, "x"]),
  );
  expect(list.map(([path]) => path)).toEqual(["/", "/assets/a.js", "/fonts/a.woff2"]);
  expect(later).toEqual([]);
  expect(precache([["index.html", "y"]])[0][0]![1]).not.toBe(list[0]![1]);
});

const chunk = (
  fileName: string,
  imports: Array<string> = [],
  dynamicImports: Array<string> = [],
  world?: string,
) => ({
  fileName,
  imports,
  dynamicImports,
  isEntry: fileName === "index.js",
  isDynamicEntry: fileName !== "index.js",
  facadeModuleId: world ? `/repo/apps/web/src/world/${world}.ts` : null,
});

test("what only a later world's set reaches is left for when it is asked for", () => {
  const worlds = laterWorlds([
    chunk("index.js", [], ["play.js"]),
    chunk("play.js", ["shared.js"], ["market.js", "bakery.js"]),
    chunk("shared.js"),
    chunk("market.js", ["shared.js", "stalls.js"], [], "market"),
    chunk("bakery.js", ["stalls.js"], [], "bakery"),
    chunk("stalls.js"),
  ]);
  expect([...worlds]).toEqual([
    ["market.js", ["market"]],
    ["stalls.js", ["market", "bakery"]],
    ["bakery.js", ["bakery"]],
  ]);
  const [first, later] = precache(
    ["index.js", "market.js"].map((name) => [name, "x"]),
    worlds,
  );
  expect(first.map(([path]) => path)).toEqual(["/index.js"]);
  expect(later.map(([path, , of]) => [path, of])).toEqual([["/market.js", ["market"]]]);
});

test("a model and a walking child are left for when it is asked for, under names that an update keeps", () => {
  const [first, later] = precache(
    ["assets/village-Ab1_-xY9.glb", "assets/tala-walk-Ab1_-xY9.webp", "assets/index-abc.js"].map(
      (name) => [name, "x"],
    ),
  );
  expect(first.map(([path]) => path)).toEqual(["/assets/index-abc.js"]);
  expect(later.map(([path, , of]) => [path, of])).toEqual([
    ["/assets/tala-walk-Ab1_-xY9.webp", ["assets/tala-walk.webp"]],
    ["/assets/village-Ab1_-xY9.glb", ["assets/village.glb"]],
  ]);
});
