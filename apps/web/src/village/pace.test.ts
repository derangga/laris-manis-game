import { expect, test } from "bun:test";
import { createPace } from "./pace";

// Frames `gap` ms apart for `ms`, and whether any of them said slow.
function run(pace: ReturnType<typeof createPace>, from: number, ms: number, gap: number) {
  let slow = false;
  for (let time = from; time <= from + ms; time += gap) {
    slow = pace(time, true) || slow;
  }
  return slow;
}

test("is slow only under 40 frames a second for 5 seconds", () => {
  expect(run(createPace(), 0, 60_000, 1000 / 60)).toBe(false);
  expect(run(createPace(), 0, 60_000, 1000 / 41)).toBe(false);
  expect(run(createPace(), 0, 4900, 100)).toBe(false);
  expect(run(createPace(), 0, 5100, 1000 / 30)).toBe(true);
  // A short stutter in a fast shift.
  const pace = createPace();
  run(pace, 0, 10_000, 16);
  expect(run(pace, 11_500, 10_000, 16)).toBe(false);
});

test("does not count the time that the page was hidden", () => {
  const pace = createPace();
  run(pace, 0, 4000, 16);
  expect(run(pace, 30_000, 4000, 16)).toBe(false);
});

test("starts afresh after the shift stood", () => {
  const pace = createPace();
  run(pace, 0, 4000, 50);
  expect(pace(4050, false)).toBe(false);
  expect(run(pace, 60_000, 4000, 50)).toBe(false);
  expect(run(pace, 64_050, 1200, 50)).toBe(true);
});
