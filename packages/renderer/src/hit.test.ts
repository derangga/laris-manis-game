import { expect, test } from "bun:test";
import { hit } from "./hit";
import type { Sprite, Tile } from "./sprite";

const tile: Tile = { box: [0, 0, 20, 10], pivot: [0, 0], shapes: [] };

test("a miss is -1", () => {
  const targets: Array<Sprite> = [{ tile, x: 100, y: 100 }];
  expect(hit(targets, 121, 105, 0)).toBe(-1);
  expect(hit(targets, 110, 99, 0)).toBe(-1);
  expect(hit([], 0, 0, 48)).toBe(-1);
});

test("a target smaller than the smallest size answers out to its edge", () => {
  // Drawn 20 x 10 around (110, 105).
  const targets: Array<Sprite> = [{ tile, x: 100, y: 100 }];
  expect(hit(targets, 134, 129, 48)).toBe(0);
  expect(hit(targets, 86, 81, 48)).toBe(0);
  expect(hit(targets, 135, 105, 48)).toBe(-1);
  expect(hit(targets, 110, 80, 48)).toBe(-1);
});

test("the front one wins where two overlap", () => {
  const targets: Array<Sprite> = [
    { tile, x: 0, y: 0 },
    { tile, x: 10, y: 0 },
  ];
  expect(hit(targets, 15, 5, 0)).toBe(1);
  expect(hit(targets, 5, 5, 0)).toBe(0);
});

test("a turned target answers where it is drawn", () => {
  // A quarter turn clockwise: the box covers x 90 to 100 and y 100 to 120.
  const targets: Array<Sprite> = [{ tile, x: 100, y: 100, rotation: Math.PI / 2 }];
  expect(hit(targets, 91, 119, 0)).toBe(0);
  expect(hit(targets, 110, 105, 0)).toBe(-1);
});

test("a mirrored target answers on the mirrored side of its pivot", () => {
  const targets: Array<Sprite> = [{ tile, x: 100, y: 100, scaleX: -2 }];
  expect(hit(targets, 61, 105, 0)).toBe(0);
  expect(hit(targets, 101, 105, 0)).toBe(-1);
});
