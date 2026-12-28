import { expect, test } from "bun:test";
import { blockOf, gaitFor } from "./walk";

test("a near place is a step at an easy pace, and a far one a run that is never too fast", () => {
  expect(gaitFor(1)).toEqual({ gait: "step", speed: 1.4 });
  expect(gaitFor(2.85)).toEqual({ gait: "step", speed: 1.5 });
  expect(gaitFor(3.8)).toEqual({ gait: "run", speed: 2.4 });
  expect(gaitFor(5.7)).toEqual({ gait: "run", speed: 3 });
  // From 1-1 to the sign of the market, which takes 5.2 s.
  expect(gaitFor(18.8)).toEqual({ gait: "run", speed: 3.6 });
});

test("the child faces the way they go, up and down a road", () => {
  // Blocks of a strip: to the right up, along and down, then the same to the left.
  expect([-0.6, 0, 0.6].map((slope) => blockOf(slope, false))).toEqual([0, 1, 2]);
  // The same road walked back goes the other way.
  expect([-0.6, 0, 0.6].map((slope) => blockOf(slope, true))).toEqual([5, 4, 3]);
});
