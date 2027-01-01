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
  for (const path of ["/privasi", "/ketentuan", "/gabung/ABC234", "/manifest.webmanifest"]) {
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
      "link-preview.jpg",
      "privasi.html",
      "tentang.html",
      "ketentuan.html",
      "sitemap.xml",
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

test("the account is left for when it is asked for, so a guest never downloads it", () => {
  const account = (file: string, imports: Array<string>) => ({
    ...chunk(`${file}.js`, imports),
    facadeModuleId: `/repo/apps/web/src/account/${file}`,
  });
  const later = laterWorlds([
    chunk("index.js", ["ui.js"], ["app.ts.js", "AccountCard.tsx.js"]),
    chunk("ui.js"),
    chunk("effect.js"),
    account("app.ts", ["effect.js"]),
    account("AccountCard.tsx", ["app.ts.js", "ui.js"]),
  ]);
  expect([...later.keys()].toSorted()).toEqual(["AccountCard.tsx.js", "app.ts.js", "effect.js"]);
});

test("what a world's set asks for later is left for that world", () => {
  const worlds = laterWorlds([
    chunk("index.js", [], ["play.js", "village.js"]),
    chunk("play.js", [], ["market.js"]),
    chunk("village.js"),
    chunk("market.js", [], ["story.js"], "market"),
    { ...chunk("story.js"), facadeModuleId: "/repo/apps/web/src/story/market.tsx" },
  ]);
  expect([...worlds]).toEqual([
    ["market.js", ["market"]],
    ["story.js", ["market"]],
  ]);
  const [, later] = precache([["assets/market-Ab1_-xY9.glb", "x"]], worlds);
  expect(later.map(([, , of]) => of)).toEqual([["assets/market.glb"]]);
});

test("a picture that only a later world asks for is kept with that world", () => {
  const asks = (...importedAssets: Array<string>) => ({
    viteMetadata: { importedAssets: new Set(importedAssets) },
  });
  const worlds = laterWorlds([
    { ...chunk("index.js", [], ["market.js"]), ...asks("oyen.webp") },
    { ...chunk("market.js", [], [], "market"), ...asks("oyen.webp", "pasar.webp") },
  ]);
  expect([...worlds]).toEqual([
    ["market.js", ["market"]],
    ["pasar.webp", ["market"]],
  ]);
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
  // Also when a later world asks for it, or a player of that world would get both children.
  const strip = "assets/bimo-stride-walk-Ab1_-xY9.webp";
  const [, market] = precache([[strip, "x"]], new Map([[strip, ["market"]]]));
  expect(market.map(([, , of]) => of)).toEqual([["assets/bimo-stride-walk.webp"]]);
  // A phone never asks for the large picture of a map.
  const [kept, asked] = precache(
    ["assets/pasar-Ab1_-xY9.webp", "assets/pasar-large-Ab1_-xY9.webp"].map((name) => [name, "x"]),
  );
  expect(kept.map(([path]) => path)).toEqual(["/assets/pasar-Ab1_-xY9.webp"]);
  expect(asked.map(([, , of]) => of)).toEqual([["assets/pasar-large.webp"]]);
});

test("an update brings the people of a place to a player who has only the place", () => {
  const [first, later] = precache(
    ["assets/market-Ab1_-xY9.glb", "assets/market-people-Ab1_-xY9.glb"].map((name) => [name, "x"]),
  );
  expect(first).toEqual([]);
  // As the worker's install picks them: every file of a world that has a marker.
  const kept = (...marked: Array<string>) =>
    later.filter(([, , of]) => of.some((world) => marked.includes(world))).map(([path]) => path);
  expect(kept("assets/market.glb")).toEqual([
    "/assets/market-Ab1_-xY9.glb",
    "/assets/market-people-Ab1_-xY9.glb",
  ]);
  // The people, whom later worlds need too, do not bring the place.
  expect(kept("assets/market-people.glb")).toEqual(["/assets/market-people-Ab1_-xY9.glb"]);
  // The first one is what the worker marks when the file is asked for.
  expect(later.map(([, , of]) => of[0])).toEqual(["assets/market.glb", "assets/market-people.glb"]);
});

test("the moving things of a map are left for when the map asks for them", () => {
  const sheets = ["assets/warung-life-Ab1_-xY9.webp", "assets/warung-life-large-Ab1_-xY9.webp"];
  const [first, later] = precache(sheets.map((name) => [name, "x"]));
  expect(first).toEqual([]);
  expect(later.map(([, , of]) => of)).toEqual([
    ["assets/warung-life.webp"],
    ["assets/warung-life-large.webp"],
  ]);
});

test("the sharp floor of a world is left for the screen that asks for it", () => {
  const floors = [
    "assets/village-ground-Ab1_-xY9.webp",
    "assets/village-ground-large-Ab1_-xY9.webp",
  ];
  const [first, later] = precache(floors.map((name) => [name, "x"]));
  expect(first).toEqual([]);
  expect(later.map(([, , of]) => of)).toEqual([
    ["assets/village-ground.webp"],
    ["assets/village-ground-large.webp"],
  ]);
});

test("the people of the branches are kept for a player who has any of the four cities", () => {
  const [, later] = precache(
    ["assets/branch-people-Ab1_-xY9.glb", "assets/bali-Ab1_-xY9.glb"].map((name) => [name, "x"]),
  );
  const places = later.find(([path]) => path.includes("people"))?.[2];
  expect(places).toEqual(
    ["branch-people", "bandung", "yogya", "bali", "jakarta"].map((name) => `assets/${name}.glb`),
  );
});
