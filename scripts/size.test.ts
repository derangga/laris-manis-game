import { expect, test } from "bun:test";
import { entryChunks } from "./size";

test("follows static imports from the entry, each chunk once", () => {
  const chunks = entryChunks({
    "index.html": { file: "index.js", isEntry: true, imports: ["a", "b"], dynamicImports: ["c"] },
    a: { file: "a.js", imports: ["b"] },
    b: { file: "b.js" },
    c: { file: "c.js" },
  });
  expect(chunks).toEqual(["index.js", "a.js", "b.js"]);
});
