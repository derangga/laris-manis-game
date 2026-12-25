import { expect, test } from "bun:test";
import { gzipSync } from "node:zlib";
import { OFFSETS, readLook3, STRIDE, UV_STEPS } from "@laris/renderer/look3/model";
import type { Part } from "@laris/renderer/look3/model";
import { bend, stanceAt } from "@laris/renderer/look3/moves";
import { compose } from "@laris/renderer/3d/math";
import { modelLimit } from "../../../../scripts/size";

const file = await Bun.file(new URL("village.glb", import.meta.url)).arrayBuffer();
const model = readLook3(file);
const view = new DataView(model.vertices);
const cornersOf = ({ first, count }: Part) => [
  ...new Set(model.indices.subarray(first, first + count)),
];
const placeOf = (vertex: number) =>
  [0, 4, 8].map((axis) => view.getFloat32(vertex * STRIDE + axis, true));
const bytesOf = (vertex: number, offset: number, size: number) =>
  Array.from({ length: size }, (_, i) => view.getUint8(vertex * STRIDE + offset + i));

test("has everything that the shift draws", () => {
  for (const name of ["World", "Casters", "Ground", "Counter", "Oyen", "Oyen_Tail"]) {
    expect(model.parts.get(name)?.count).toBeGreaterThan(0);
  }
  for (const name of ["SoySauce", "Noodles", "Soap", "Egg", "Bag", "Note", "Tray", "Basket"]) {
    expect(model.parts.get(name)?.count).toBeGreaterThan(0);
  }
  expect([...model.people.keys()].toSorted()).toEqual(
    ["Bapak", "Ibu", "Kid", "Nenek", "Tala", "Villager_1", "Villager_2", "Villager_3"].toSorted(),
  );
  expect([...model.moves.keys()].toSorted()).toEqual([
    "Ask",
    "Cheer",
    "Counter",
    "Idle",
    "Pay",
    "Walk",
    "Wave",
  ]);
  expect([...model.cameras.keys()].toSorted()).toEqual(["Look_Count", "Look_Wide"]);
  // The shader has room for 18 bones.
  expect(model.bones).toHaveLength(18);
  expect(gzipSync(new Uint8Array(file)).length).toBeLessThanOrEqual(modelLimit("village.glb"));
});

test("every corner of a part lies in its box, with a picture and a look that exist", () => {
  for (const [name, part] of model.parts) {
    const corners = cornersOf(part);
    const places = corners.map(placeOf);
    for (const axis of [0, 1, 2]) {
      const values = places.map((place) => place[axis]!);
      expect(Math.min(...values), name).toBeCloseTo(part.min[axis]!, 2);
      expect(Math.max(...values), name).toBeCloseTo(part.max[axis]!, 2);
    }
    for (const corner of corners) {
      const [look = -1, layer = -1] = bytesOf(corner, OFFSETS.kind, 2);
      expect(look).toBeLessThan(model.looks.length);
      expect(layer).toBeLessThan(model.pictures.length - 1);
    }
  }
});

test("the eyes lie in the lower left quarter of the picture of the face", () => {
  const tala = model.people.get("Tala")!.part;
  const face = cornersOf(tala).filter(
    (vertex) => bytesOf(vertex, OFFSETS.kind + 1, 1)[0]! >= model.faces,
  );
  expect(face.length).toBeGreaterThan(10);
  for (const vertex of face) {
    const at = vertex * STRIDE + OFFSETS.uv;
    expect(view.getInt16(at, true)).toBeLessThanOrEqual(UV_STEPS / 2);
    expect(view.getInt16(at + 2, true)).toBeGreaterThanOrEqual(UV_STEPS / 2);
  }
});

test("a villager is the same body in other clothes", () => {
  const ibu = model.people.get("Ibu")!.part;
  const other = model.people.get("Villager_1")!.part;
  const colors = (part: Part) =>
    new Set(cornersOf(part).map((vertex) => bytesOf(vertex, OFFSETS.color, 3).join()));
  expect(other.count).toBe(ibu.count);
  expect(cornersOf(other).map(placeOf)).toEqual(cornersOf(ibu).map(placeOf));
  expect(colors(other)).not.toEqual(colors(ibu));
});

test("a body keeps its feet on the ground, and its size, while it stands and walks", () => {
  const { part, scale } = model.people.get("Kid")!;
  const corners = cornersOf(part);
  for (const [move, frame] of [
    ["Idle", 0],
    ["Idle", 30],
    ["Walk", 0],
    ["Walk", 7],
  ] as const) {
    const rows = bend(
      ...([model, stanceAt(model, move, frame, true)] as const),
      compose([2, 0, 0], [0, 0, 0, 1], [scale, scale, scale]),
    );
    const heights = corners.map((vertex) => {
      const [x = 0, y = 0, z = 0] = placeOf(vertex);
      const bones = bytesOf(vertex, OFFSETS.bones, 4);
      return bytesOf(vertex, OFFSETS.weights, 4).reduce((sum, weight, i) => {
        const row = bones[i]! * 12 + 4;
        const [a = 0, b = 0, c = 0, d = 0] = rows.subarray(row, row + 4);
        return sum + (weight / 255) * (a * x + b * y + c * z + d);
      }, 0);
    });
    expect(Math.abs(Math.min(...heights)), move).toBeLessThan(0.05);
    expect(Math.max(...heights), move).toBeGreaterThan(part.max[1] * scale * 0.9);
  }
});

test("refuses a file that is cut off or is something else", () => {
  expect(() => readLook3(file.slice(0, file.byteLength - 9))).toThrow("cut off");
  expect(() => readLook3(new ArrayBuffer(64))).toThrow("not a .glb");
});
