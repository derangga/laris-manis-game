import { expect, test } from "bun:test";
import { compose, turnAround } from "../3d/math";
import { bend, mixStances, pointOn, rowsOf, stanceAt } from "./moves";

// A leg of two bones, with a hip at 1 m and a knee at 0.5 m.
const HIP = [0, 1, 0] as const;
const KNEE = [0, 0.5, 0] as const;
const FOOT = [0, 0, 0] as const;
const still = [0, 0, 0, 1];
const quarter = [...turnAround([1, 0, 0], Math.PI / 2)];
// Three keys, 2 frames apart: standing, the knee a quarter turn, standing. The second one drops too.
const keys = Float32Array.from(
  [
    [...still, ...still, 0, 0, 0],
    [...still, ...quarter, 0, -0.2, 0],
    [...still, ...still, 0, 0, 0],
  ].flat(),
);
const model = {
  bones: [
    { name: "hips", parent: -1, head: HIP },
    { name: "shin", parent: 0, head: KNEE },
  ],
  moves: new Map([["Kick", { first: 0, count: 3, step: 2 }]]),
  keys,
};
const near = (point: ReadonlyArray<number>, expected: ReadonlyArray<number>) =>
  expected.forEach((value, axis) => expect(point[axis]).toBeCloseTo(value, 5));
const here = compose([0, 0, 0], [0, 0, 0, 1], [1, 1, 1]);

test("a turned knee carries the foot, and the knee follows the hips", () => {
  const rows = bend(model, stanceAt(model, "Kick", 2), here);
  near(pointOn(rows, 0, KNEE), [0, 0.3, 0]);
  near(pointOn(rows, 1, KNEE), [0, 0.3, 0]);
  near(pointOn(rows, 1, FOOT), [0, 0.3, -0.5]);
});

test("a body stands where its place says, turned and scaled", () => {
  const world = compose([3, 0, 1], turnAround([0, 1, 0], Math.PI / 2), [2, 2, 2]);
  const rows = bend(model, stanceAt(model, "Kick", 0), world);
  near(pointOn(rows, 1, [0, 0, 0.5]), [4, 0, 1]);
  near(pointOn(rowsOf(world), 0, [0, 0, 0.5]), [4, 0, 1]);
});

test("a movement stops at its last key, or starts again", () => {
  const start = stanceAt(model, "Kick", 0);
  expect(stanceAt(model, "Kick", 99)).toEqual(start);
  expect(stanceAt(model, "Kick", -5)).toEqual(start);
  expect(stanceAt(model, "Kick", 6, true)).toEqual(stanceAt(model, "Kick", 2));
  expect(stanceAt(model, "Kick", -2, true)).toEqual(stanceAt(model, "Kick", 2));
});

test("mixes turns the short way around, and keeps them turns", () => {
  const a = Float32Array.of(0, 0, 0, 1, 0, 0, 0);
  const b = Float32Array.of(0, 0, 0, -1, 0, 2, 0);
  expect([...mixStances(a, b, 0.25, new Float32Array(7))]).toEqual([0, 0, 0, 1, 0, 0.5, 0]);
  const half = stanceAt(model, "Kick", 1).subarray(4, 8);
  expect(Math.hypot(...half)).toBeCloseTo(1, 5);
  near([...half], [...turnAround([1, 0, 0], Math.PI / 4)]);
});
