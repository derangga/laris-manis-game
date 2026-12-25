import { expect, test } from "bun:test";
import { itemAt, mixCameras, project, viewProjection } from "./camera";
import { readGlb } from "./glb";
import { apply, NO_TURN, turnAround } from "./math";
import { ITEMS, posesAt, worldsOf } from "./motion";

const model = readGlb(await Bun.file(new URL("warung.glb", import.meta.url)).arrayBuffer());
const CUSTOMER = model.cameras.get("Camera_1_Customer")!;
const TABLE = model.cameras.get("Camera_2_Items")!;
const SCREEN = { width: 844, height: 390 };

const worlds = worldsOf(model.nodes, posesAt(0, new Map(), true));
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

// From world_to_camera_view in Blender, in pixels of an 844 x 390 render.
test.each([
  [CUSTOMER, "Egg", 102.15, 347.15],
  [CUSTOMER, "SoySauce", 376.59, 347.15],
  [CUSTOMER, "Oyen_Tail", 504.55, 319.48],
  [CUSTOMER, "Ibu_Forearm_L", 288.52, 262.8],
  [TABLE, "Egg", 75.78, 227],
  [TABLE, "SoySauce", 406.53, 227],
  [TABLE, "Oyen_Tail", 561.85, 179.66],
  [TABLE, "Ibu_Forearm_L", 278.44, 58.51],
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
  const small = { width: 640, height: 360 };
  const wide = { width: 1000, height: 390 };
  const egg = targets[0]!;
  const share = middle(egg, viewProjection(TABLE, SCREEN)).x / SCREEN.width;
  expect(middle(egg, viewProjection(TABLE, small), small).x / small.width).toBeCloseTo(share, 5);
  const { y } = middle(egg, viewProjection(TABLE, SCREEN));
  expect(middle(egg, viewProjection(TABLE, wide), wide).y).toBeCloseTo(y, 5);
});

test("the camera starts and ends exactly at the two views, and turns steadily between them", () => {
  for (const [t, camera] of [
    [0, CUSTOMER],
    [1, TABLE],
  ] as const) {
    const mixed = mixCameras(CUSTOMER, TABLE, t);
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
    const view = viewProjection(mixCameras(CUSTOMER, TABLE, step / 20), SCREEN);
    for (const target of targets) {
      expect(itemAt(targets, view, SCREEN, middle(target, view), 48)).toBe(target.name);
    }
  }
});

test("a tap uses the camera of that moment", () => {
  const start = viewProjection(CUSTOMER, SCREEN);
  const halfway = viewProjection(mixCameras(CUSTOMER, TABLE, 0.5), SCREEN);
  const seen = middle(targets[0]!, halfway);
  expect(itemAt(targets, halfway, SCREEN, seen, 48)).toBe("Egg");
  expect(itemAt(targets, start, SCREEN, seen, 48)).toBeUndefined();
});

test("a thin item answers to 48 pixels, and Ibu, Oyen and the empty counter to nothing", () => {
  const view = viewProjection(CUSTOMER, SCREEN);
  const bottle = middle(targets[3]!, view);
  expect(itemAt(targets, view, SCREEN, { x: bottle.x + 23, y: bottle.y }, 48)).toBe("SoySauce");
  expect(itemAt(targets, view, SCREEN, { x: bottle.x + 40, y: bottle.y }, 48)).toBeUndefined();
  expect(itemAt(targets, view, SCREEN, { x: 210, y: 160 }, 48)).toBeUndefined();
  expect(itemAt(targets, view, SCREEN, { x: 480, y: 280 }, 48)).toBeUndefined();
});
