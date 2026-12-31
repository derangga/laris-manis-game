import { expect, test } from "bun:test";
import { hit } from "./hit";

// 20 x 10 around (110, 105).
const one = { x: 100, y: 100, width: 20, height: 10 };

test("a miss is -1", () => {
  expect(hit([one], 121, 105, 0)).toBe(-1);
  expect(hit([one], 110, 99, 0)).toBe(-1);
  expect(hit([], 0, 0, 48)).toBe(-1);
});

test("a target smaller than the smallest size answers out to its edge", () => {
  expect(hit([one], 134, 129, 48)).toBe(0);
  expect(hit([one], 86, 81, 48)).toBe(0);
  expect(hit([one], 135, 105, 48)).toBe(-1);
  expect(hit([one], 110, 80, 48)).toBe(-1);
});

test("the front one wins where two overlap", () => {
  const targets = [
    { x: 0, y: 0, width: 20, height: 10 },
    { x: 10, y: 0, width: 20, height: 10 },
  ];
  expect(hit(targets, 15, 5, 0)).toBe(1);
  expect(hit(targets, 5, 5, 0)).toBe(0);
});
