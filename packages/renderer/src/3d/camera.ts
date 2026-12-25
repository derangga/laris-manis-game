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

export type Shot = Camera & {
  // For a picture as wide as the screen. It shows the same width on every screen, because beside it
  // the model has holes. Then it looks this many times closer, that far right and up of the middle:
  // 1 is half of the picture.
  readonly crop?: { readonly zoom: number; readonly right: number; readonly up: number };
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
  { position, rotation, yfov, crop }: Shot,
  { width, height }: Size,
): Mat4 {
  const aspect = width / height;
  const { zoom, right, up } = crop ?? { zoom: 1, right: 0, up: 0 };
  const narrow = FRAMED / aspect;
  const y = zoom / (Math.tan(yfov / 2) * (crop ? narrow : Math.max(1, narrow)));
  const projection: Mat4 = [
    [y / aspect, 0, 0, 0],
    [0, y, 0, 0],
    [right * zoom, up * zoom, (FAR + NEAR) / (NEAR - FAR), -1],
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
