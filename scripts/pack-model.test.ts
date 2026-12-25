import { expect, test } from "bun:test";
import { FLOATS, readGlb } from "../packages/renderer/src/3d/glb";
import { packModel } from "./pack-model";

// A .glb as Blender writes it: two objects of the same shape, one a child of the other.
function plain() {
  const data = [
    new Float32Array([-1.2345, 0, 0.5, 2.5, 0.0007, -3, 0.25, 1.5, 0]),
    new Float32Array([0, 1, 0, 0.6, 0.8, 0, -0.36, 0.48, -0.8]),
    new Uint16Array([0, 1, 2, 2, 1, 0]),
    new Uint16Array([65_535, 0, 100, 65_535, 1, 2, 3, 4, 5, 6, 7, 8]),
  ];
  let byteOffset = 0;
  const bufferViews = data.map(({ byteLength }) => {
    const view = { byteOffset };
    byteOffset += byteLength;
    return view;
  });
  const box = { min: [-1.2345, 0, -3], max: [2.5, 1.5, 0.5] };
  const json = JSON.stringify({
    accessors: [
      { bufferView: 0, componentType: 5126, count: 3, type: "VEC3", ...box },
      { bufferView: 1, componentType: 5126, count: 3, type: "VEC3" },
      { bufferView: 2, componentType: 5123, count: 6, type: "SCALAR" },
      { bufferView: 3, componentType: 5123, count: 3, type: "VEC4" },
    ],
    bufferViews,
    cameras: [{ perspective: { yfov: 0.5, znear: 0.1 } }],
    materials: [{ name: "red", pbrMetallicRoughness: { baseColorFactor: [1, 0, 0, 1] } }],
    meshes: [{ COLOR_0: 3 }, {}].map((color) => ({
      primitives: [{ attributes: { POSITION: 0, NORMAL: 1, ...color }, indices: 2, material: 0 }],
    })),
    nodes: [
      { name: "A", mesh: 0, children: [1], translation: [1, 2, 3] },
      { name: "B", mesh: 1, rotation: [0, 1, 0, 0], scale: [2, 2, 2] },
      { name: "Camera", camera: 0 },
    ],
    scenes: [{ nodes: [0, 2] }],
  });
  const padded = json.padEnd(Math.ceil(json.length / 4) * 4);
  const header = (...words: Array<number>) => new Uint32Array(words);
  const binLength = Math.ceil(byteOffset / 4) * 4;
  return new Blob([
    header(0x46_54_6c_67, 2, 28 + padded.length + binLength, padded.length, 0x4e_4f_53_4a),
    padded,
    header(binLength, 0x00_4e_49_42),
    ...data,
    new Uint8Array(binLength - byteOffset),
  ]).arrayBuffer();
}

const warung = Bun.file(new URL("../apps/web/src/world/warung.glb", import.meta.url));

test.each([
  ["a small file", plain],
  // Once it is packed, this only shows that packing it again changes nothing.
  ["warung.glb", () => warung.arrayBuffer()],
])("the game reads the same model from the packed form of %s", async (_name, load) => {
  const file = await load();
  const before = readGlb(file);
  const after = readGlb(new Uint8Array(packModel(file)).buffer);
  const noBox = ({ nodes }: typeof before) =>
    nodes.map(({ mesh, ...node }) => ({ ...node, mesh: mesh && { ...mesh, min: 0, max: 0 } }));
  expect(noBox(after)).toEqual(noBox(before));
  // The box is rounded like the vertices in it.
  for (const [i, { mesh }] of before.nodes.entries()) {
    const box = (one: typeof mesh) => [...(one?.min ?? []), ...(one?.max ?? [])];
    const packed = box(after.nodes[i]!.mesh);
    for (const [at, value] of box(mesh).entries()) {
      expect(Math.abs(packed[at]! - value)).toBeLessThan(0.0005);
    }
  }
  expect(after.cameras).toEqual(before.cameras);
  expect(after.indices).toEqual(before.indices);
  expect(after.vertices.length).toBe(before.vertices.length);
  let moved = 0;
  let turned = 0;
  let offLength = 0;
  let recolored = 0;
  for (let at = 0; at < before.vertices.length; at += FLOATS) {
    const was = before.vertices.subarray(at, at + FLOATS);
    const is = after.vertices.subarray(at, at + FLOATS);
    moved = Math.max(moved, Math.hypot(is[0]! - was[0]!, is[1]! - was[1]!, is[2]! - was[2]!));
    const dot = is[3]! * was[3]! + is[4]! * was[4]! + is[5]! * was[5]!;
    turned = Math.max(turned, Math.acos(Math.min(1, dot / Math.hypot(...was.subarray(3, 6)))));
    offLength = Math.max(offLength, Math.abs(Math.hypot(...is.subarray(3, 6)) - 1));
    recolored += [6, 7, 8, 9].filter((i) => is[i] !== was[i]).length;
  }
  expect(moved).toBeLessThan(0.0005);
  expect(turned).toBeLessThan(Math.PI / 180);
  expect(offLength).toBeLessThan(1e-3);
  expect(recolored).toBe(0);
});

test("refuses a file that is not a whole .glb", async () => {
  const packed = new Uint8Array(packModel(await plain()));
  expect(() => readGlb(new ArrayBuffer(4))).toThrow("not a glTF 2.0 file");
  expect(() => readGlb(new TextEncoder().encode("<!doctype html>".repeat(9)).buffer)).toThrow(
    "not a glTF 2.0 file",
  );
  expect(() => readGlb(packed.buffer.slice(0, packed.length - 8))).toThrow("cut off");
});
