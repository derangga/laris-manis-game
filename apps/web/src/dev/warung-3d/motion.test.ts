import { expect, test } from "bun:test";
import { readGlb } from "./glb";
import { HOP_SECONDS, posesAt, worldsOf } from "./motion";

const { nodes } = readGlb(await Bun.file(new URL("warung.glb", import.meta.url)).arrayBuffer());
const FRAME = 1 / 60;
const none: ReadonlyMap<string, number> = new Map();

const placeOf = (name: string, time: number, hops = none, still = false) =>
  worldsOf(nodes, posesAt(time, hops, still))[nodes.findIndex((node) => node.name === name)]![3];

test("no part jumps from one frame to the next, also when Ibu arrives and waves again", () => {
  // The columns of a matrix are its turn in radians, nearly, and its place. The raised arm is fastest.
  let last = worldsOf(nodes, posesAt(0, none, false));
  for (let time = FRAME; time < 14; time += FRAME) {
    const now = worldsOf(nodes, posesAt(time, none, false));
    const changes = now.flatMap((world, index) =>
      world.flatMap((column, at) =>
        column.map((value, axis) => Math.abs(value - last[index]![at]![axis]!)),
      ),
    );
    expect(Math.max(...changes)).toBeLessThan(0.15);
    last = now;
  }
});

test("Ibu starts out of sight at the left and ends where Blender has her", () => {
  expect(placeOf("Ibu", 0)[0]).toBeLessThan(-2.9);
  const place = placeOf("Ibu", 5);
  const rest = placeOf("Ibu", 5, none, true);
  for (const axis of [0, 1, 2] as const) {
    expect(place[axis]).toBeCloseTo(rest[axis], 6);
  }
});

test("a hop goes up and comes back, and only for its own item", () => {
  const hops = new Map([["Egg", 4]]);
  const ground = placeOf("Egg", 0)[1];
  expect(placeOf("Egg", 4 + HOP_SECONDS / 2, hops)[1]).toBeCloseTo(ground + 0.15, 6);
  expect(placeOf("Egg", 4 + HOP_SECONDS, hops)[1]).toBe(ground);
  expect(placeOf("Soap", 4 + HOP_SECONDS / 2, hops)[1]).toBe(placeOf("Soap", 0)[1]);
});

test("nothing moves with reduced motion, not even after a tap", () => {
  const start = worldsOf(nodes, posesAt(0, none, true));
  const later = worldsOf(nodes, posesAt(4.2, new Map([["Egg", 4]]), true));
  expect(later).toEqual(start);
});
