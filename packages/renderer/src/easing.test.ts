import { expect, test } from "bun:test";
import { fastStart, inOut } from "./easing";

test.each([fastStart, inOut])("%p goes from 0 to 1", (ease) => {
  expect(ease(0)).toBe(0);
  expect(ease(1)).toBe(1);
});

test("a fast start is past half way early", () => {
  expect(fastStart(0.2)).toBeGreaterThan(0.5);
  expect(inOut(0.5)).toBe(0.5);
});
