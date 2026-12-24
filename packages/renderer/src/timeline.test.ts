import { expect, test } from "bun:test";
import { fastStart, inOut } from "./easing";
import { createTrack, moveTo, valueAt } from "./timeline";

test("moves from its value to the target and stays there", () => {
  const track = createTrack(10, inOut);
  moveTo(track, 20, 1, 2);
  expect([0, 1, 2, 3, 9].map((time) => valueAt(track, time))).toEqual([10, 10, 15, 20, 20]);
});

test("a movement started halfway through another has no jump", () => {
  const track = createTrack(0, fastStart);
  moveTo(track, 100, 0, 1);
  const before = valueAt(track, 0.5);
  moveTo(track, -40, 0.5, 1);
  expect(valueAt(track, 0.5)).toBe(before);
  expect(Math.abs(valueAt(track, 0.501) - before)).toBeLessThan(1);
  expect(valueAt(track, 1.5)).toBe(-40);
});

test("a duration of 0 changes at once", () => {
  const track = createTrack(0, inOut);
  moveTo(track, 5, 3, 0);
  expect(valueAt(track, 3)).toBe(5);
});
