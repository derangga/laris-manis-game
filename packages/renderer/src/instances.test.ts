import { expect, test } from "bun:test";
import type { Region } from "./atlas";
import { FLOATS, writeInstances } from "./instances";
import type { Tile } from "./sprite";

const tile: Tile = { box: [0, 0, 8, 4], pivot: [4, 4], shapes: [] };
const region: Region = {
  atlas: 0,
  width: 8,
  height: 4,
  pivotX: 4,
  pivotY: 4,
  u0: 0,
  v0: 0.25,
  u1: 0.5,
  v1: 1,
};
const regions = new Map([[tile, region]]);

test("writes each sprite in list order, with defaults", () => {
  const data = new Float32Array(2 * FLOATS);
  writeInstances(
    data,
    [
      { tile, x: 1, y: 2 },
      { tile, x: 3, y: 4, scaleX: -2, scaleY: 0.5, rotation: 1, tint: [0.5, 0.25, 1, 0.75] },
    ],
    regions,
  );
  const first = [1, 2, 1, 1, 0, 8, 4, 4, 4, 0, 0.25, 0.5, 1, 1, 1, 1, 1];
  const second = [3, 4, -2, 0.5, 1, 8, 4, 4, 4, 0, 0.25, 0.5, 1, 0.5, 0.25, 1, 0.75];
  expect([...data]).toEqual(first.concat(second));
});

test("refuses a tile that is in no atlas", () => {
  const stray = { ...tile };
  expect(() =>
    writeInstances(new Float32Array(FLOATS), [{ tile: stray, x: 0, y: 0 }], regions),
  ).toThrow("no atlas");
});
