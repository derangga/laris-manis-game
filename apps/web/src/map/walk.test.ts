import { expect, test } from "bun:test";
import { blockOf, gaitFor } from "./walk";

test("a near place is a step at an easy pace, and a far one a run that arrives in time", () => {
  expect(gaitFor(1, 1900)).toEqual({ gait: "step", speed: 1.4 });
  expect(gaitFor(3.8, 1900)).toEqual({ gait: "step", speed: 2 });
  expect(gaitFor(9.5, 1900)).toEqual({ gait: "run", speed: 5 });
});

test("the child faces the way they go, up and down a road", () => {
  // Blocks of a strip: to the right up, along and down, then the same to the left.
  expect([-0.6, 0, 0.6].map((slope) => blockOf(slope, false))).toEqual([0, 1, 2]);
  // The same road walked back goes the other way.
  expect([-0.6, 0, 0.6].map((slope) => blockOf(slope, true))).toEqual([5, 4, 3]);
});
