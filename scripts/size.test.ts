import { expect, test } from "bun:test";
import { chunksOf, modelLimit } from "./size";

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
  "src/shift3d/solid.ts": { file: "solid.js", imports: ["e", "a"] },
  e: { file: "e.js" },
  "src/village/village.ts": { file: "village.js", imports: ["e"] },
};

test("follows static imports from the entry, a shift and its look, each chunk once", () => {
  const shared = ["index.js", "a.js", "b.js", "play.js", "d.js"];
  expect(chunksOf(manifest, "2d")).toEqual([...shared, "flat.js"]);
  expect(chunksOf(manifest, "3d")).toEqual([...shared, "solid.js", "e.js"]);
  expect(chunksOf(manifest, "village")).toEqual([...shared, "village.js", "e.js"]);
});

test("fails when a chunk of a shift is missing", () => {
  const index = { "index.html": { file: "index.js", isEntry: true } };
  expect(() => chunksOf(index, "2d")).toThrow("src/shift/Play.tsx");
  const play = { ...index, "src/shift/Play.tsx": { file: "play.js" } };
  expect(() => chunksOf(play, "2d")).toThrow("src/shift/flat.ts");
  expect(() => chunksOf(play, "3d")).toThrow("src/shift3d/solid.ts");
});

test("only the village may be larger than the other models", () => {
  expect(modelLimit("assets/village-Ab_1.glb")).toBe(600 * 1024);
  expect(modelLimit("assets/warung-Ab_1.glb")).toBe(200 * 1024);
});
