import { expect, test } from "bun:test";
import { fastStart, inOut, thereAndBack } from "./easing";

test.each([fastStart, inOut])("%p goes from 0 to 1", (ease) => {
  expect(ease(0)).toBe(0);
  expect(ease(1)).toBe(1);
});

test("a fast start is past half way early", () => {
  expect(fastStart(0.2)).toBeGreaterThan(0.5);
  expect(inOut(0.5)).toBe(0.5);
});

test("there and back repeats", () => {
  expect([0, 0.25, 0.5, 0.75, 1, 1.5].map(thereAndBack)).toEqual([0, 0.5, 1, 0.5, 0, 1]);
});
