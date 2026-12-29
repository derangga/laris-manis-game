import { expect, test } from "bun:test";
import { chunksOf, groundLimit, modelLimit, pictureLimit } from "./size";

const entry = {
  file: "index.js",
  isEntry: true,
  imports: ["a", "b"],
  dynamicImports: ["src/shift/Play.tsx", "c"],
};

const manifest = {
  "index.html": entry,
  a: { file: "a.js", imports: ["b"] },
  b: { file: "b.js" },
  c: { file: "c.js" },
  "src/shift/Play.tsx": { file: "play.js", imports: ["index.html", "d"], dynamicImports: ["c"] },
  d: { file: "d.js" },
  "src/shift/flat.ts": { file: "flat.js", imports: ["d"] },
  e: { file: "e.js" },
  "src/village/village.ts": { file: "village.js", imports: ["e"] },
};

test("follows static imports from the entry, a shift and its look, each chunk once", () => {
  const shared = ["index.js", "a.js", "b.js", "play.js", "d.js"];
  expect(chunksOf(manifest, "2d")).toEqual([...shared, "flat.js"]);
  expect(chunksOf(manifest, "village")).toEqual([...shared, "village.js", "e.js"]);
});

test("a stage of the market adds its set, and in 2D its drawings", () => {
  const market = {
    ...manifest,
    "src/world/market.ts": { file: "market.js", imports: ["d"], dynamicImports: ["e"] },
    "src/world/market-drawings.ts": { file: "drawings.js", imports: ["src/world/market.ts"] },
  };
  expect(chunksOf(market, "2d", "market").slice(-3)).toEqual([
    "flat.js",
    "market.js",
    "drawings.js",
  ]);
  expect(chunksOf(market, "village", "market").slice(-3)).toEqual([
    "village.js",
    "e.js",
    "market.js",
  ]);
  expect(() => chunksOf(manifest, "2d", "market")).toThrow("src/world/market.ts");
});

test("a stage of the hypermarket adds its set in the village", () => {
  const hypermarket = { ...manifest, "src/world/hypermarket.ts": { file: "hypermarket.js" } };
  expect(chunksOf(hypermarket, "village", "hypermarket").at(-1)).toBe("hypermarket.js");
});

test("fails when a chunk of a shift is missing", () => {
  const index = { "index.html": { file: "index.js", isEntry: true } };
  expect(() => chunksOf(index, "2d")).toThrow("src/shift/Play.tsx");
  const play = { ...index, "src/shift/Play.tsx": { file: "play.js" } };
  expect(() => chunksOf(play, "2d")).toThrow("src/shift/flat.ts");
  expect(() => chunksOf(play, "village")).toThrow("src/village/village.ts");
});

test("each model in the village look has its own limit", () => {
  expect(modelLimit("assets/village-Ab_1.glb")).toBe(600 * 1024);
  expect(modelLimit("assets/market-Ab_1.glb")).toBe(560 * 1024);
  expect(modelLimit("assets/market-people-Ab_1.glb")).toBe(560 * 1024);
  expect(modelLimit("assets/bakery-people-Ab_1.glb")).toBe(260 * 1024);
  expect(modelLimit("assets/bakery-Ab_1.glb")).toBe(360 * 1024);
  expect(modelLimit("assets/minimarket-people-Ab_1.glb")).toBe(260 * 1024);
  expect(modelLimit("assets/minimarket-Ab_1.glb")).toBe(360 * 1024);
  expect(modelLimit("assets/hypermarket-people-Ab_1.glb")).toBe(300 * 1024);
  expect(modelLimit("assets/hypermarket-Ab_1.glb")).toBe(360 * 1024);
  expect(modelLimit("assets/branch-people-Ab_1.glb")).toBe(260 * 1024);
  expect(modelLimit("assets/bandung-Ab_1.glb")).toBe(160 * 1024);
  expect(modelLimit("assets/yogya-Ab_1.glb")).toBe(160 * 1024);
  expect(modelLimit("assets/bali-Ab_1.glb")).toBe(160 * 1024);
  expect(modelLimit("assets/jakarta-Ab_1.glb")).toBe(160 * 1024);
  expect(modelLimit("assets/other-Ab_1.glb")).toBe(200 * 1024);
});

test("the floor for a phone has a lower limit than the one for a computer", () => {
  expect(groundLimit("assets/village-ground-Ab_1.webp")).toBe(250 * 1024);
  expect(groundLimit("assets/village-ground-large-Ab_1.webp")).toBe(400 * 1024);
});

test("a picture as wide as the screen has a limit for each of its two sizes", () => {
  expect(pictureLimit("assets/story-1-Ab_1-xY9.webp")).toBe(220 * 1024);
  expect(pictureLimit("assets/story-1-large-Ab_1-xY9.webp")).toBe(300 * 1024);
  expect(pictureLimit("assets/scene-market-1-Ab_1-xY9.webp")).toBe(220 * 1024);
  expect(pictureLimit("assets/scene-market-1-large-Ab_1-xY9.webp")).toBe(300 * 1024);
  expect(pictureLimit("assets/scene-market-shut-Ab_1-xY9.webp")).toBeUndefined();
  expect(pictureLimit("assets/village-ground-Ab_1-xY9.webp")).toBeUndefined();
});
