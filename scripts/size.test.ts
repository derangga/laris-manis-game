import { expect, test } from "bun:test";
import { firstChunks } from "./size";

const entry = {
  file: "index.js",
  isEntry: true,
  imports: ["a", "b"],
  dynamicImports: ["src/shift/Play.tsx", "c"],
};

test("follows static imports from the entry and from a shift, each chunk once", () => {
  const chunks = firstChunks({
    "index.html": entry,
    a: { file: "a.js", imports: ["b"] },
    b: { file: "b.js" },
    c: { file: "c.js" },
    "src/shift/Play.tsx": { file: "play.js", imports: ["index.html", "d"], dynamicImports: ["c"] },
    d: { file: "d.js" },
  });
  expect(chunks).toEqual(["index.js", "a.js", "b.js", "play.js", "d.js"]);
});

test("fails when the chunk of a shift is missing", () => {
  expect(() => firstChunks({ "index.html": { file: "index.js", isEntry: true } })).toThrow(
    "src/shift/Play.tsx",
  );
});
