import { expect, test } from "bun:test";
import { mixCameras, project, viewProjection } from "./camera";
import type { Camera } from "./camera";
import { NO_TURN, turnAround } from "./math";
import type { Vec3 } from "./math";

const NEAR: Camera = { position: [0, 1, 5], rotation: NO_TURN, yfov: 0.5 };
const FAR: Camera = {
  position: [1, 3, 9],
  rotation: turnAround([1, 0, 0], -0.2),
  yfov: 0.4,
};
const SCREEN = { width: 612, height: 390 };
const on = (camera: Camera, point: Vec3, size = SCREEN) =>
  project(viewProjection(camera, size), point, size);

test("what the camera looks at is in the middle, x goes right and y goes up", () => {
  const middle = on(NEAR, [0, 1, 0]);
  expect(middle.x).toBeCloseTo(306, 5);
  expect(middle.y).toBeCloseTo(195, 5);
  // 5 away, half of the picture is as high as 5 times the tangent of half its angle.
  expect(on(NEAR, [0, 1 + 5 * Math.tan(0.25), 0]).y).toBeCloseTo(0, 5);
  expect(on(NEAR, [0.5, 1, 0]).x).toBeGreaterThan(306);
});

test("a narrower screen keeps the width of the scene, and a wider one keeps the height", () => {
  const small = { width: 408, height: 360 };
  const wide = { width: 768, height: 390 };
  const point: Vec3 = [-0.8, 0.4, 0];
  const { x, y } = on(NEAR, point);
  expect(on(NEAR, point, small).x / small.width).toBeCloseTo(x / SCREEN.width, 5);
  expect(on(NEAR, point, wide).y).toBeCloseTo(y, 5);
});

test("a cropped picture shows the same width on every screen, closer and to the side", () => {
  const crop = { zoom: 2, right: -0.5, up: 0 };
  // The left edge of the whole picture is its left edge too, and the middle its right edge.
  const edge: Vec3 = [-5 * Math.tan(0.25) * (612 / 390), 1, 0];
  for (const size of [
    { width: 640, height: 360 },
    { width: 844, height: 390 },
    { width: 640, height: 480 },
  ]) {
    const view = viewProjection({ ...NEAR, crop }, size);
    expect(project(view, edge, size).x).toBeCloseTo(0, 5);
    expect(project(view, [0, 1, 0], size).x).toBeCloseTo(size.width, 5);
    expect(project(view, [0, 1, 0], size).y).toBeCloseTo(size.height / 2, 5);
  }
});

test("a move starts and ends exactly at the two views, and turns steadily between them", () => {
  for (const [t, camera] of [
    [0, NEAR],
    [1, FAR],
  ] as const) {
    const mixed = mixCameras(NEAR, FAR, t);
    expect(mixed.yfov).toBeCloseTo(camera.yfov, 6);
    for (const axis of [0, 1, 2, 3] as const) {
      expect(mixed.rotation[axis]).toBeCloseTo(camera.rotation[axis], 6);
    }
  }
  const quarter = { ...NEAR, rotation: turnAround([1, 0, 0], Math.PI / 2) };
  const third = mixCameras(NEAR, quarter, 1 / 3).rotation;
  expect(2 * Math.asin(third[0])).toBeCloseTo(Math.PI / 6, 6);
});
