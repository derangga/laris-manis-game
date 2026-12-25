import { expect, test } from "bun:test";
import { apply } from "../3d/math";
import { sunView } from "./renderer";

const SUN = [-0.48, 0.72, 0.5] as const;
const length = Math.hypot(...SUN);
const sun = [SUN[0] / length, SUN[1] / length, SUN[2] / length] as const;
const box = { min: [-3, 0, -2], max: [4, 2, 1] } as const;
const view = sunView(sun, box);

test("a shadow picture holds its whole box", () => {
  for (const x of [box.min[0], box.max[0]]) {
    for (const y of [box.min[1], box.max[1]]) {
      for (const z of [box.min[2], box.max[2]]) {
        for (const value of apply(view, [x, y, z, 1]).slice(0, 3)) {
          expect(Math.abs(value)).toBeLessThanOrEqual(1.0001);
        }
      }
    }
  }
});

test("what is nearer to the sun falls on the same place, and in front", () => {
  const [x, y, z] = apply(view, [1, 0, 0, 1]);
  const above = apply(view, [1 + sun[0] * 2, sun[1] * 2, sun[2] * 2, 1]);
  expect(above[0]).toBeCloseTo(x, 6);
  expect(above[1]).toBeCloseTo(y, 6);
  expect(above[2]).toBeLessThan(z);
});
