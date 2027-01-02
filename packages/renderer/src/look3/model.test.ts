import { expect, test } from "bun:test";
import { addPerson, OFFSETS, STRIDE } from "./model";
import type { Look3Model } from "./model";

// A file of one body of one corner, with a look and a layer. Its pictures are the ground and one
// borrowed layer, then its own face.
function personFile(look: number, layer: number) {
  // Bytes of each stream of one corner. Only its look and its layer are not 0.
  const streams = [6, 3, 4, 2, 4, 4, 4, 6, 0];
  const names = ["position", "normal", "color", "kind", "uv", "bones", "weights", "index", "moves"];
  const face = [7];
  let byteOffset = 0;
  const bufferViews = [...streams, face.length].map((byteLength) => {
    byteOffset += byteLength;
    return { byteOffset: byteOffset - byteLength, byteLength };
  });
  const blob = new Uint8Array(byteOffset);
  blob.set([look, layer], 6 + 3 + 4);
  // One triangle of the one corner: how far each index lies behind the highest so far.
  blob.set([0, 1, 1], 6 + 3 + 4 + 2 + 4 + 4 + 4);
  blob.set(face, byteOffset - face.length);
  const mesh = {
    first: 0,
    count: 3,
    vertex: 0,
    vertices: 1,
    step: 1,
    middle: [0, 0, 0],
    min: [0, 0, 0],
    max: [0, 0, 0],
    line: 0,
  };
  const json = new TextEncoder().encode(
    JSON.stringify({
      bufferViews,
      images: [
        { name: "ground", mimeType: "image/webp" },
        { name: "atlas", mimeType: "image/webp" },
        { name: "face-one", mimeType: "image/webp", bufferView: streams.length },
      ],
      extras: {
        looks: [[1], [2]],
        meshes: { One: mesh },
        vertices: 1,
        skinned: 1,
        indices: 3,
        streams: Object.fromEntries(names.map((name, i) => [name, i])),
        bones: [],
        moves: {},
        people: { One: { mesh: "One", scale: 1 } },
        cameras: {},
        places: {},
        sun: [0, 1, 0],
      },
    }),
  );
  const file = new Uint8Array(28 + json.length + blob.length);
  const head = new DataView(file.buffer);
  head.setUint32(0, 0x46_54_6c_67, true);
  head.setUint32(12, json.length, true);
  head.setUint32(20 + json.length, blob.length, true);
  file.set(json, 20);
  file.set(blob, 28 + json.length);
  return file.buffer;
}

const model = (looks: number, layers: number): Look3Model => ({
  vertices: new ArrayBuffer(STRIDE),
  indices: new Uint32Array(3),
  parts: new Map(),
  looks: Array.from({ length: looks }, (_, i) => [i + 1]),
  pictures: Array.from({ length: layers + 1 }, (_, i) => new Blob([`${i}`])),
  faces: 0,
  bones: [],
  moves: new Map(),
  keys: new Float32Array(),
  people: new Map(),
  cameras: new Map(),
  places: new Map(),
  sun: [0, 1, 0],
});

const kindOf = (joined: Look3Model) => [
  ...new Uint8Array(joined.vertices, STRIDE + OFFSETS.kind, 2),
];

// The village has one look and one layer, and the file one more of each.
const village = model(1, 1);

test("a look and a picture of a person's own go behind those of the world", () => {
  const joined = addPerson(model(5, 4), village, personFile(1, 1));
  expect(kindOf(joined)).toEqual([5, 4]);
  expect(joined.looks[5]).toEqual([2]);
  expect(joined.pictures).toHaveLength(6);
  // His one corner lies behind the one of the world.
  expect([...joined.indices.subarray(3)]).toEqual([1, 1, 1]);
  expect(joined.people.get("One")?.part.first).toBe(3);
});

test("what the person borrows from the village keeps its number", () => {
  expect(kindOf(addPerson(model(5, 4), village, personFile(0, 0)))).toEqual([0, 0]);
});
