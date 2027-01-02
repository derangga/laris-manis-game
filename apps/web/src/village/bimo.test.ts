// Bimo's file borrows from the village alone, and the game adds him to a world of any chain.
import { describe, expect, test } from "bun:test";
import { addPerson, OFFSETS, readLook3, STRIDE } from "@laris/renderer/look3/model";
import type { Look3Model } from "@laris/renderer/look3/model";
import { present } from "../present";
import { modelFile, readChain } from "./models";

const SHOP = [
  "village",
  "market-people",
  "bakery-people",
  "minimarket-people",
  "hypermarket-people",
  "branch-people",
];
// The chains of village.ts.
const CHAINS = [
  ["village"],
  ["village", "market-people", "market"],
  ["village", "market-people", "bakery-people", "bakery"],
  ["village", "market-people", "bakery-people", "minimarket-people", "minimarket"],
  [...SHOP.slice(0, 5), "hypermarket"],
  ...["bandung", "yogya", "bali", "jakarta"].map((city) => [...SHOP, city]),
];

const village = await readChain("village");
const file = await modelFile("bimo");
// As his file is read on the village, where his numbers are as exported.
const alone = readLook3(file, village);

// The look, the picture and the rest of each corner of Bimo, in the order of his triangles.
const bimoOf = (model: Look3Model) => {
  const { part } = present(model.people.get("Bimo"), "Bimo");
  const bytes = new Uint8Array(model.vertices);
  return [...model.indices.subarray(part.first, part.first + part.count)].map((corner) => {
    const vertex = bytes.slice(corner * STRIDE, (corner + 1) * STRIDE);
    const look = vertex[OFFSETS.kind] ?? 0;
    const layer = vertex[OFFSETS.kind + 1] ?? 0;
    vertex.fill(0, OFFSETS.kind, OFFSETS.kind + 2);
    return { vertex, look: present(model.looks[look], "a look"), layer };
  });
};
const expected = bimoOf(alone);

describe.each(CHAINS)("Bimo in %s to %s", (...chain) => {
  test("joins with his own looks and face", async () => {
    const world = await readChain(...chain);
    const joined = addPerson(world, village, file);
    const corners = bimoOf(joined);
    expect(corners.map(({ vertex }) => vertex)).toEqual(expected.map(({ vertex }) => vertex));
    expect(corners.map(({ look }) => look)).toEqual(expected.map(({ look }) => look));
    // One picture for each that he used in his file, with the same bytes.
    const pictures = new Map(corners.map(({ layer }, i) => [expected[i]?.layer ?? -1, layer]));
    expect(new Set(pictures.values()).size).toBe(pictures.size);
    expect(corners.every(({ layer }, i) => pictures.get(expected[i]?.layer ?? -1) === layer)).toBe(
      true,
    );
    for (const [theirs, ours] of pictures) {
      const [was, is] = await Promise.all(
        [alone.pictures[theirs + 1], joined.pictures[ours + 1]].map((picture) =>
          present(picture, "a picture").bytes(),
        ),
      );
      expect(is).toEqual(present(was, "a picture"));
    }
    // His face changes with the mood, so it lies among the faces.
    expect(Math.max(...corners.map(({ layer }) => layer))).toBe(joined.pictures.length - 2);
    expect(joined.pictures.length - 2).toBeGreaterThanOrEqual(joined.faces);
    // A look and a picture are one byte in a corner.
    expect(joined.looks.length).toBeLessThanOrEqual(256);
    expect(joined.pictures.length - 1).toBeLessThanOrEqual(256);
  });

  test("changes nothing of the world", async () => {
    const world = await readChain(...chain);
    const joined = addPerson(world, village, file);
    expect(new Uint8Array(joined.vertices, 0, world.vertices.byteLength)).toEqual(
      new Uint8Array(world.vertices),
    );
    expect(joined.indices.subarray(0, world.indices.length)).toEqual(world.indices);
    expect([...joined.parts].slice(0, -1)).toEqual([...world.parts]);
    expect([...joined.people].slice(0, -1)).toEqual([...world.people]);
    expect(joined.looks.slice(0, world.looks.length)).toEqual([...world.looks]);
    expect(joined.pictures.slice(0, world.pictures.length)).toEqual([...world.pictures]);
    for (const key of ["faces", "bones", "moves", "keys", "cameras", "places", "sun"] as const) {
      expect(joined[key]).toBe(world[key]);
    }
  });
});
