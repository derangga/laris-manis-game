import { expect, test } from "bun:test";
import { gzipSync } from "node:zlib";
import { OFFSETS, readLook3, STRIDE, UV_STEPS } from "@laris/renderer/look3/model";
import type { Look3Model, Part } from "@laris/renderer/look3/model";
import { MARKET } from "../village/market-place";
import { modelFile, readChain } from "../village/models";

const files = await Promise.all(["market-people", "market"].map(modelFile));
const village = await readChain("village");
const people = readLook3(files[0]!, village);
const market = readLook3(files[1]!, people);
const LIMIT = 560 * 1024;
// The places of the pictures that only the warung shows. The market has its own there.
const WARUNG_ONLY = [7, 8, 10];
// Those of them that a place fills, so that no person may wear them.
const PLACE_SLOTS = [7, 10];

const cornersOf = (model: Look3Model, { first, count }: Part) => [
  ...new Set(model.indices.subarray(first, first + count)),
];
const kindOf = (model: Look3Model, corner: number) => {
  const view = new DataView(model.vertices);
  const at = corner * STRIDE + OFFSETS.kind;
  return { look: view.getUint8(at), layer: view.getUint8(at + 1) };
};

test("has the place, the goods, the notes and everyone who buys there", () => {
  for (const name of ["World", "Casters", "Ground", "Uang10", "Uang20", "Oyen", "Bag", "Tray"]) {
    expect(market.parts.get(name)?.count, name).toBeGreaterThan(0);
  }
  for (const { part } of Object.values(MARKET.goods)) {
    expect(market.parts.get(part)?.count, part).toBeGreaterThan(0);
  }
  for (const name of [...Object.values(MARKET.looks), "Tala", "Nenek", "Villager_1"]) {
    expect(market.people.get(name)?.part.count, name).toBeGreaterThan(0);
  }
  // The goods on the counter of the warung stay there.
  expect(market.parts.has("Counter")).toBe(false);
  const sizes = files.map((file) => gzipSync(new Uint8Array(file)).length);
  expect(sizes.reduce((sum, size) => sum + size)).toBeLessThanOrEqual(LIMIT);
});

test("what it borrows is drawn as in the village", () => {
  const drawn = (model: Look3Model, part: Part) => {
    const bytes = new Uint8Array(model.vertices);
    return cornersOf(model, part).map((corner) => {
      const own = bytes.subarray(corner * STRIDE, (corner + 1) * STRIDE);
      return own.join();
    });
  };
  for (const [name, { part, scale }] of village.people) {
    const there = market.people.get(name)!;
    expect(there.scale).toBe(scale);
    expect(drawn(market, there.part), name).toEqual(drawn(village, part));
  }
  expect(market.looks.slice(0, village.looks.length)).toEqual([...village.looks]);
  expect(market.bones).toBe(village.bones);
  expect(market.keys).toBe(village.keys);
  expect(market.sun).toEqual(village.sun);
});

test("every corner has a picture and a look that exist, and none of the warung", () => {
  for (const [name, part] of [
    ...market.parts,
    ...[...market.people].map(([name, { part }]) => [name, part] as const),
  ]) {
    const own = part.first >= village.indices.length;
    for (const corner of cornersOf(market, part)) {
      const { look, layer } = kindOf(market, corner);
      expect(look).toBeLessThan(market.looks.length);
      expect(layer).toBeLessThan(market.pictures.length - 1);
      if (!own) {
        expect(WARUNG_ONLY, name).not.toContain(layer);
      }
    }
  }
});

test("a place joins a chain of people, and each face keeps its picture and its calm place", () => {
  // The place brings no people of its own, and draws those before it.
  expect([...market.people.keys()]).toEqual([...people.people.keys()]);
  expect(market.faces).toBe(people.faces);
  const view = new DataView(market.vertices);
  for (const name of Object.values(MARKET.looks)) {
    const { part } = market.people.get(name)!;
    const face = cornersOf(market, part).filter(
      (corner) => kindOf(market, corner).layer >= market.faces,
    );
    expect(face.length, name).toBeGreaterThan(0);
    for (const corner of face) {
      const { layer } = kindOf(market, corner);
      expect(market.pictures[layer + 1], name).toBeDefined();
      // A mood moves half a picture from here, to the right or up.
      const at = corner * STRIDE + OFFSETS.uv;
      expect(view.getInt16(at, true), name).toBeLessThanOrEqual(UV_STEPS / 2);
      expect(view.getInt16(at + 2, true), name).toBeGreaterThanOrEqual(UV_STEPS / 2);
    }
  }
});

test("no person wears a picture that a place fills", () => {
  for (const [name, { part }] of people.people) {
    if (part.first >= village.indices.length) {
      for (const corner of cornersOf(people, part)) {
        expect(PLACE_SLOTS, name).not.toContain(kindOf(people, corner).layer);
      }
    }
  }
});

test("a market without the models before it cannot be read", () => {
  for (const file of files) {
    expect(() => readLook3(file)).toThrow("no picture");
  }
});
