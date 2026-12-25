import { expect, test } from "bun:test";
import { itemAt, mixCameras, project, viewProjection } from "@laris/renderer/3d/camera";
import { readGlb } from "@laris/renderer/3d/glb";
import { apply, NO_TURN, turnAround } from "@laris/renderer/3d/math";
import { worldsOf } from "@laris/renderer/3d/pose";

const ITEMS = ["Egg", "Noodles", "Soap", "SoySauce"];
const model = readGlb(await Bun.file(new URL("warung.glb", import.meta.url)).arrayBuffer());
const CUSTOMER = model.cameras.get("Camera_Customer")!;
const WORK = model.cameras.get("Camera_Work")!;
const SCREEN = { width: 612, height: 390 };

const worlds = worldsOf(model.nodes, new Map());
const indexOf = (name: string) => model.nodes.findIndex((node) => node.name === name);
const targets = ITEMS.map((name) => {
  const index = indexOf(name);
  const { min, max } = model.nodes[index]!.mesh!;
  return { name, world: worlds[index]!, min, max };
});
// The middle of an item on the screen.
const middle = (
  { world, min, max }: (typeof targets)[number],
  view: typeof world,
  size = SCREEN,
) => {
  const [x, y, z] = apply(world, [
    (min[0] + max[0]) / 2,
    (min[1] + max[1]) / 2,
    (min[2] + max[2]) / 2,
    1,
  ]);
  return project(view, [x, y, z], size);
};

// From world_to_camera_view in Blender, in pixels of a 612 x 390 render.
test.each([
  [CUSTOMER, "Egg", 69.45, 359.47],
  [CUSTOMER, "SoySauce", 324.48, 359.47],
  [CUSTOMER, "Oyen_Tail", 535.34, 336.47],
  [CUSTOMER, "Ibu_Forearm_L", 226.95, 278.91],
  [WORK, "Egg", 72.77, 323.02],
  [WORK, "SoySauce", 330.26, 323.02],
  [WORK, "Oyen_Tail", 544.68, 296.29],
  [WORK, "Ibu_Forearm_L", 228.34, 221.93],
])("%#: the origin of %s lands where Blender puts it", (camera, name, x, y) => {
  const [column] = worlds[indexOf(name)]!.slice(3);
  const point = project(
    viewProjection(camera, SCREEN),
    [column![0], column![1], column![2]],
    SCREEN,
  );
  expect(point.x).toBeCloseTo(x, 1);
  expect(point.y).toBeCloseTo(y, 1);
});

test("a narrower screen keeps the items inside its width, and a wider one keeps the height", () => {
  const small = { width: 408, height: 360 };
  const wide = { width: 768, height: 390 };
  const egg = targets[0]!;
  const share = middle(egg, viewProjection(WORK, SCREEN)).x / SCREEN.width;
  expect(middle(egg, viewProjection(WORK, small), small).x / small.width).toBeCloseTo(share, 5);
  const { y } = middle(egg, viewProjection(WORK, SCREEN));
  expect(middle(egg, viewProjection(WORK, wide), wide).y).toBeCloseTo(y, 5);
});

test("the camera starts and ends exactly at the two views, and turns steadily between them", () => {
  for (const [t, camera] of [
    [0, CUSTOMER],
    [1, WORK],
  ] as const) {
    const mixed = mixCameras(CUSTOMER, WORK, t);
    expect(mixed.yfov).toBeCloseTo(camera.yfov, 6);
    for (const axis of [0, 1, 2, 3] as const) {
      expect(mixed.rotation[axis]).toBeCloseTo(camera.rotation[axis], 6);
    }
  }
  const quarter = turnAround([1, 0, 0], Math.PI / 2);
  const from = { position: [0, 0, 0], rotation: NO_TURN, yfov: 1 } as const;
  const third = mixCameras(from, { ...from, rotation: quarter }, 1 / 3).rotation;
  expect(2 * Math.asin(third[0])).toBeCloseTo(Math.PI / 6, 6);
});

test("the middle of an item finds that item all the way through the camera move", () => {
  for (let step = 0; step <= 20; step++) {
    const view = viewProjection(mixCameras(CUSTOMER, WORK, step / 20), SCREEN);
    for (const target of targets) {
      expect(itemAt(targets, view, SCREEN, middle(target, view), 48)).toBe(target.name);
    }
  }
});

test("a tap uses the camera of that moment", () => {
  const [x, y, z] = CUSTOMER.position;
  const further = { ...CUSTOMER, position: [x + 1, y, z] } as const;
  const start = viewProjection(CUSTOMER, SCREEN);
  const halfway = viewProjection(mixCameras(CUSTOMER, further, 0.5), SCREEN);
  const seen = middle(targets[0]!, halfway);
  expect(itemAt(targets, halfway, SCREEN, seen, 48)).toBe("Egg");
  expect(itemAt(targets, start, SCREEN, seen, 48)).toBeUndefined();
});

test("a thin item answers to 48 pixels, and Ibu, Oyen and the empty counter to nothing", () => {
  const view = viewProjection(CUSTOMER, SCREEN);
  const bottle = middle(targets[3]!, view);
  expect(itemAt(targets, view, SCREEN, { x: bottle.x + 23, y: bottle.y }, 48)).toBe("SoySauce");
  expect(itemAt(targets, view, SCREEN, { x: bottle.x + 40, y: bottle.y }, 48)).toBeUndefined();
  expect(itemAt(targets, view, SCREEN, { x: 94, y: 160 }, 48)).toBeUndefined();
  expect(itemAt(targets, view, SCREEN, { x: 364, y: 280 }, 48)).toBeUndefined();
});
