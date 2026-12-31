import { expect, test } from "bun:test";
import { createMeasure, reportText } from "./measure";

function measured(times: ReadonlyArray<number>) {
  const measure = createMeasure();
  for (const time of times) {
    measure.add(time);
  }
  return measure.summary();
}

// `frames` even intervals that end exactly at `end`.
const even = (frames: number, end: number) =>
  Array.from({ length: frames + 1 }, (_, i) => (i * end) / frames);

test("an average of exactly 58 passes, and just below does not", () => {
  expect(measured(even(58, 1000))).toMatchObject({ average: 58, share: 1, passed: true });
  expect(measured(even(58, 1000.01)).passed).toBe(false);
});

// `slow` intervals of exactly 20 ms, which do not count as under 20, then the rest of 100 at 10 ms.
function withSlow(slow: number) {
  let time = 0;
  return [0, ...Array.from({ length: 100 }, (_, i) => (time += i < slow ? 20 : 10))];
}

test("exactly 95% under 20 ms passes, and just below does not", () => {
  expect(measured(withSlow(5))).toMatchObject({ share: 0.95, passed: true });
  expect(measured(withSlow(6))).toMatchObject({ share: 0.94, passed: false });
});

test("a single slow frame is the slowest and is averaged in", () => {
  expect(measured([1000, 1016, 1516, 1532])).toEqual({
    average: 3000 / 532,
    share: 2 / 3,
    slowest: 500,
    passed: false,
  });
});

test("no frames do not pass", () => {
  const none = { average: 0, share: 0, slowest: 0, passed: false };
  expect(measured([])).toEqual(none);
  expect(measured([5000])).toEqual(none);
});

test("add returns the time measured so far", () => {
  const measure = createMeasure();
  expect(measure.add(500)).toBe(0);
  expect(measure.add(516)).toBe(16);
});

test("the report rounds down and gives no verdict with reduced motion", () => {
  const facts = {
    loadTime: 411.6,
    screen: { width: 844, height: 390 },
    pixelRatio: 3,
    sideways: true,
    dev: false,
    still: false,
    userAgent: "Test",
  };
  const close = { average: 57.99, share: 0.9499, slowest: 33.4, passed: false };
  expect(reportText(close, facts).split("\n").slice(0, 5)).toEqual([
    "Result: not passed",
    "Average fps: 57.9",
    "Share under 20 ms: 94.9%",
    "Slowest frame: 33.4 ms",
    "Load time: 412 ms",
  ]);
  const still = reportText({ ...close, passed: true }, { ...facts, still: true });
  expect(still.split("\n")[0]).toBe("Result: no verdict. Run again with reduced motion off.");
  const more = reportText(close, { ...facts, more: ["Drawn with: WebGL2", "Copies: 1"] });
  expect(more.split("\n").slice(-2)).toEqual(["Drawn with: WebGL2", "Copies: 1"]);
});
