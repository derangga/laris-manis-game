// Bends a body: a movement gives each bone a turn, and the bones give the shader one matrix each.
// All turns are around the axes of the body as it stands, so a bone needs only its place.
import type { Mat4 } from "../3d/math";
import { present } from "../present";
import type { Look3Model } from "./model";

// A turn for each bone, then the move of the hips.
export type Stance = Float32Array;
type Body = Pick<Look3Model, "bones" | "moves" | "keys">;

export const FRAMES_PER_SECOND = 24;
// Of one bone in the list for the shader: three rows of four.
export const ROWS = 12;

/** Mixes two stances into `into`, which may be one of them. */
export function mixStances(a: Stance, b: Stance, t: number, into: Stance): Stance {
  const turns = a.length - 3;
  for (let i = 0; i < turns; i += 4) {
    let dot = 0;
    for (let k = i; k < i + 4; k++) {
      dot += (a[k] ?? 0) * (b[k] ?? 0);
    }
    // The short way around.
    const side = dot < 0 ? -t : t;
    let length = 0;
    for (let k = i; k < i + 4; k++) {
      const value = (a[k] ?? 0) * (1 - t) + (b[k] ?? 0) * side;
      into[k] = value;
      length += value * value;
    }
    length = Math.sqrt(length) || 1;
    for (let k = i; k < i + 4; k++) {
      into[k] = (into[k] ?? 0) / length;
    }
  }
  for (let i = turns; i < a.length; i++) {
    into[i] = (a[i] ?? 0) * (1 - t) + (b[i] ?? 0) * t;
  }
  return into;
}

/** The stance at a frame of a movement. One that repeats ends as it starts. */
export function stanceAt(model: Body, name: string, frame: number, repeats = false): Stance {
  const { first, count, step } = present(model.moves.get(name), name);
  const last = count - 1;
  const at = frame / step;
  const key = repeats ? ((at % last) + last) % last : Math.min(last, Math.max(0, at));
  const from = Math.min(last - 1, Math.floor(key));
  const size = model.bones.length * 4 + 3;
  const stance = (index: number) =>
    model.keys.subarray((first + index) * size, (first + index + 1) * size);
  return mixStances(stance(from), stance(from + 1), key - from, new Float32Array(size));
}

// A thing without bones: its place as the only one.
export const rowsOf = (world: Mat4): Float32Array =>
  Float32Array.from({ length: ROWS }, (_, i) => world[i % 4]?.[Math.floor(i / 4)] ?? 0);

/** The matrices of a body that stands at `world`. */
export function bend({ bones }: Pick<Body, "bones">, stance: Stance, world: Mat4): Float32Array {
  const root = rowsOf(world);
  const rows = new Float32Array(bones.length * ROWS);
  const turns = bones.length * 4;
  for (const [index, { name, parent, head }] of bones.entries()) {
    const x = stance[index * 4] ?? 0;
    const y = stance[index * 4 + 1] ?? 0;
    const z = stance[index * 4 + 2] ?? 0;
    const w = stance[index * 4 + 3] ?? 0;
    const turn = [
      [1 - 2 * (y * y + z * z), 2 * (x * y - z * w), 2 * (x * z + y * w)],
      [2 * (x * y + z * w), 1 - 2 * (x * x + z * z), 2 * (y * z - x * w)],
      [2 * (x * z - y * w), 2 * (y * z + x * w), 1 - 2 * (x * x + y * y)],
    ] as const;
    // Around its own place, so that place moves only with the hips.
    const move = turn.map(
      ([a, b, c], axis) =>
        (head[axis] ?? 0) +
        (name === "hips" ? (stance[turns + axis] ?? 0) : 0) -
        a * head[0] -
        b * head[1] -
        c * head[2],
    );
    // The parent comes first, so its matrix is done.
    const above = parent < 0 ? root : rows.subarray(parent * ROWS, (parent + 1) * ROWS);
    for (let row = 0; row < 3; row++) {
      const [a = 0, b = 0, c = 0, d = 0] = above.subarray(row * 4, row * 4 + 4);
      const to = index * ROWS + row * 4;
      for (let column = 0; column < 3; column++) {
        rows[to + column] =
          a * (turn[0][column] ?? 0) + b * (turn[1][column] ?? 0) + c * (turn[2][column] ?? 0);
      }
      rows[to + 3] = a * (move[0] ?? 0) + b * (move[1] ?? 0) + c * (move[2] ?? 0) + d;
    }
  }
  return rows;
}

// Of a person of size 1, in meters: how far the dark under the body goes past their shoes or their
// skirt, how wide it is under a foot, and how high a foot is when it has none left.
const BODY_PAST = 0.22;
const FOOT_WIDE = 0.17;
const FOOT_HIGH = 0.12;
// A foot reaches further to the front than to the back.
const FOOT_FORWARD = 0.035;

/**
 * The soft dark on the floor under a bent body: under the body and under each foot. Each has four
 * numbers: x, z, how wide it is, and how dark, from 0 to 1. `hem` is how far the body reaches at the
 * floor.
 */
export function darkUnder(
  { bones }: Pick<Body, "bones">,
  rows: Float32Array,
  hem: number,
): Float32Array {
  const feet = ["foot.L", "foot.R"].map((name) => {
    const bone = bones.findIndex((one) => one.name === name);
    const [side] = present(bones[bone], name).head;
    const [x, y, z] = pointOn(rows, bone, [side, 0, FOOT_FORWARD]);
    return { x, z, near: Math.min(1, Math.max(0, 1 - y / FOOT_HIGH)) };
  });
  const [left, right] = [present(feet[0], "a foot"), present(feet[1], "a foot")];
  const size = Math.hypot(rows[0] ?? 0, rows[4] ?? 0, rows[8] ?? 0);
  const under = [(left.x + right.x) / 2, (left.z + right.z) / 2, (hem + BODY_PAST) * size, 0.6];
  return Float32Array.from(
    under.concat(...feet.map(({ x, z, near }) => [x, z, FOOT_WIDE * size, 0.75 * near])),
  );
}

/** Where a point of the standing body is, after `bend`. */
export function pointOn(
  rows: Float32Array,
  bone: number,
  [x, y, z]: readonly [number, number, number],
) {
  const at = (row: number) => {
    const [a = 0, b = 0, c = 0, d = 0] = rows.subarray(
      bone * ROWS + row * 4,
      bone * ROWS + row * 4 + 4,
    );
    return a * x + b * y + c * z + d;
  };
  return [at(0), at(1), at(2)] as const;
}
