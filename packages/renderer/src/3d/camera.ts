import {
  apply,
  compose,
  mix,
  mixTurns,
  mixVec3,
  multiply,
  NO_MOVE,
  NO_SCALE,
  NO_TURN,
} from "./math";
import type { Mat4, Quat, Vec3 } from "./math";

export type Camera = {
  readonly position: Vec3;
  readonly rotation: Quat;
  // The angle from the bottom to the top of the picture.
  readonly yfov: number;
};

type Size = { readonly width: number; readonly height: number };

// The cameras are framed in Blender for the scene of the large approved phone, without its number
// panel.
const FRAMED = 612 / 390;
// The nearest thing is 2 away, and the sky at most 23.
const NEAR = 0.5;
const FAR = 40;

export const mixCameras = (a: Camera, b: Camera, t: number): Camera => ({
  position: mixVec3(a.position, b.position, t),
  rotation: mixTurns(a.rotation, b.rotation, t),
  yfov: mix(a.yfov, b.yfov, t),
});

// From the world to the screen. A narrower screen sees the same width and more above and below.
export function viewProjection(
  { position, rotation, yfov }: Camera,
  { width, height }: Size,
): Mat4 {
  const aspect = width / height;
  const y = 1 / (Math.tan(yfov / 2) * Math.max(1, FRAMED / aspect));
  const projection: Mat4 = [
    [y / aspect, 0, 0, 0],
    [0, y, 0, 0],
    [0, 0, (FAR + NEAR) / (NEAR - FAR), -1],
    [0, 0, (2 * FAR * NEAR) / (NEAR - FAR), 0],
  ];
  const [qx, qy, qz, qw] = rotation;
  const turnBack = compose(NO_MOVE, [-qx, -qy, -qz, qw], NO_SCALE);
  const moveBack = compose([-position[0], -position[1], -position[2]], NO_TURN, NO_SCALE);
  return multiply(projection, multiply(turnBack, moveBack));
}

// Where a point lands on the screen, from the top left corner.
export function project(view: Mat4, [x, y, z]: Vec3, { width, height }: Size) {
  const [clipX, clipY, , w] = apply(view, [x, y, z, 1]);
  return { x: ((clipX / w + 1) / 2) * width, y: ((1 - clipY / w) / 2) * height };
}

export type Target = {
  readonly name: string;
  readonly world: Mat4;
  // The corners of its box, in its own units.
  readonly min: Vec3;
  readonly max: Vec3;
};

// The item under a point of the screen. `view` and the worlds are those of the last drawn frame, so
// the answer fits what the player saw, also while the camera moves. An item answers to at least
// `smallest` on both sides, and where two overlap, the one with the nearest middle wins.
export function itemAt(
  targets: ReadonlyArray<Target>,
  view: Mat4,
  size: Size,
  point: { readonly x: number; readonly y: number },
  smallest: number,
): string | undefined {
  let nearest = Infinity;
  let found: string | undefined;
  for (const { name, world, min, max } of targets) {
    const toScreen = multiply(view, world);
    const corners = [min[0], max[0]].flatMap((x) =>
      [min[1], max[1]].flatMap((y) =>
        [min[2], max[2]].map((z) => project(toScreen, [x, y, z], size)),
      ),
    );
    const xs = corners.map(({ x }) => x);
    const ys = corners.map(({ y }) => y);
    const [left, right] = [Math.min(...xs), Math.max(...xs)];
    const [top, bottom] = [Math.min(...ys), Math.max(...ys)];
    const offX = Math.abs(point.x - (left + right) / 2);
    const offY = Math.abs(point.y - (top + bottom) / 2);
    const inside =
      offX <= Math.max(right - left, smallest) / 2 && offY <= Math.max(bottom - top, smallest) / 2;
    const distance = Math.hypot(offX, offY);
    if (inside && distance < nearest) {
      nearest = distance;
      found = name;
    }
  }
  return found;
}
