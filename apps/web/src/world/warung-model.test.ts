import { COLORS } from "@laris/art/colors";
import { expect, test } from "bun:test";
import { FLOATS, readGlb } from "@laris/renderer/3d/glb";

const ITEMS = ["Egg", "Noodles", "Soap", "SoySauce"];
const file = await Bun.file(new URL("warung.glb", import.meta.url)).arrayBuffer();
const model = readGlb(file);
const nodeOf = (name: string) => model.nodes.find((node) => node.name === name)!;

// The first `size` numbers at `offset` of every vertex that a mesh draws.
function parts(name: string, offset: number, size: number) {
  const { first, count } = nodeOf(name).mesh!;
  return [...model.indices.subarray(first, first + count)].map((vertex) => [
    ...model.vertices.subarray(vertex * FLOATS + offset, vertex * FLOATS + offset + size),
  ]);
}

test("has every name that the shift asks for, and a parent before its children", () => {
  const names = new Set(model.nodes.map(({ name }) => name));
  const people = ["Ibu", "Kid", "Bapak", "Nenek"];
  const parts = ["Body", "Head", "Eyes", "Face_Calm", "Face_Sad", "Face_Happy"];
  const arms = ["Arm_R", "Forearm_R", "Arm_L", "Forearm_L"];
  const goods = [...ITEMS, "Bag", "Note", "Money_Pile"];
  for (const name of [
    ...people.flatMap((who) => [who, ...[...parts, ...arms].map((part) => `${who}_${part}`)]),
    ...goods.flatMap((good) => [good, `Shadow_${good}`]),
    "Shadow_Person",
    "Shadow_Hand",
    "Oyen_Body",
    "Oyen_Head",
    "Oyen_Tail",
    "Sachets_Pink",
    "Sachets_Green",
    ...[2, 3, 5].flatMap((count) =>
      Array.from({ length: count }, (_, i) => `Slot_${count}_${i + 1}`),
    ),
    ...["Station", "Queue_1", "Queue_2", "Offstage", "Nenek", "Note", "Pile"].map(
      (place) => `Place_${place}`,
    ),
    "Place_Bag_Waiting",
    "Place_Bag_Given",
    "Camera_Customer",
    "Camera_Work",
    "Camera_Pay",
  ]) {
    expect(names).toContain(name);
  }
  expect(model.nodes[nodeOf("Ibu_Forearm_L").parent!]!.name).toBe("Ibu_Arm_L");
  for (const [index, { parent }] of model.nodes.entries()) {
    expect(parent ?? -1).toBeLessThan(index);
  }
  expect(Math.max(...model.indices)).toBe(model.vertices.length / FLOATS - 1);
});

test("every vertex lies in the box of its mesh and has a normal of length 1", () => {
  for (const name of [...ITEMS, "Ibu_Head", "Awning"]) {
    const { min, max } = nodeOf(name).mesh!;
    for (const position of parts(name, 0, 3)) {
      for (const [axis, value] of position.entries()) {
        expect(value).toBeGreaterThanOrEqual(min[axis]! - 1e-5);
        expect(value).toBeLessThanOrEqual(max[axis]! + 1e-5);
      }
    }
    for (const normal of parts(name, 3, 3)) {
      expect(Math.hypot(...normal)).toBeCloseTo(1, 3);
    }
  }
});

test("the colors are those of colors.ts, made linear", () => {
  const linear = (hex: string) =>
    [1, 3, 5].map((start) => {
      const value = Number.parseInt(hex.slice(start, start + 2), 16) / 255;
      return value <= 0.04045 ? value / 12.92 : ((value + 0.055) / 1.055) ** 2.4;
    });
  const [first] = parts("Egg", 6, 4);
  for (const [index, value] of [...linear(COLORS.egg), 1].entries()) {
    expect(first![index]).toBeCloseTo(value, 4);
  }
});

test("a shadow is dark in the middle and gone at its edge", () => {
  expect(nodeOf("Shadow_Egg").mesh!.kind).toBe("shadow");
  const alphas = parts("Shadow_Egg", 9, 1).flat();
  expect(Math.max(...alphas)).toBeCloseTo(0.62, 2);
  expect(Math.min(...alphas)).toBe(0);
});

test("refuses a file that is not a whole .glb", () => {
  expect(() => readGlb(new ArrayBuffer(4))).toThrow("not a glTF 2.0 file");
  expect(() => readGlb(new TextEncoder().encode("<!doctype html>".repeat(9)).buffer)).toThrow(
    "not a glTF 2.0 file",
  );
  expect(() => readGlb(file.slice(0, file.byteLength / 2))).toThrow("cut off");
});
