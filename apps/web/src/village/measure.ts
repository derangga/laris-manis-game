// How the tests of a world measure its people and the page over them.
import type { Vec3 } from "@laris/renderer/3d/math";
import { OFFSETS, STRIDE } from "@laris/renderer/look3/model";
import type { Look3Model } from "@laris/renderer/look3/model";
import { bend, pointOn, stanceAt } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { present } from "../present";
import { OPEN_WRIST, standAt, turnWrist } from "./figures";
import type { Spot } from "./figures";

export type Box = { left: number; right: number; top: number; bottom: number };
type View = (point: Vec3) => { x: number; y: number };

export const apartBoxes = (a: Box, b: Box) =>
  a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
// A bubble with a text of this many letters, about 8 wide each, in rows of 20.
export const bubbleSize = (letters: number, maxWidth: number) => {
  const width = Math.min(maxWidth, letters * 8 + 28);
  return { width, height: Math.ceil((letters * 8) / (width - 28)) * 20 + 23 };
};

export const boneOf = (model: Look3Model, name: string) =>
  model.bones.findIndex((one) => one.name === name);

// A body that stands there, or one with the open hand out.
export const bodyAt = (model: Look3Model, name: string, at: Spot, turn: number, open = false) => {
  const stance = open
    ? stanceAt(model, "Pay", 20)
    : stanceAt(model, name === "Tala" ? "Counter" : "Idle", 0);
  if (open) {
    turnWrist(model, stance, 1, OPEN_WRIST);
  }
  return bend(model, stance, standAt(at, turn, present(model.people.get(name), name).scale));
};

// From the chin to the forehead, and from ear to ear.
export const faceOf = (
  model: Look3Model,
  view: View,
  name: string,
  at: Spot,
  turn: number,
): Box => {
  const rows = bodyAt(model, name, at, turn);
  const bone = boneOf(model, "head");
  const head = present(model.bones[bone], "a head").head;
  const on = (x: number, y: number) =>
    view(pointOn(rows, bone, [head[0] + x, head[1] + y, head[2]]));
  return {
    left: on(-0.18, 0.2).x,
    right: on(0.18, 0.2).x,
    top: on(0, 0.33).y,
    bottom: on(0, 0.06).y,
  };
};

/** The corners of a part, each in the standing body, with its bone and whether it is of the face. */
export function cornersOf(model: Look3Model, name: string) {
  const { part } = model.people.get(name) ?? { part: present(model.parts.get(name), name) };
  const data = new DataView(model.vertices);
  return [...new Set(model.indices.subarray(part.first, part.first + part.count))].map((corner) => {
    const start = corner * STRIDE;
    const weights = [0, 1, 2, 3].map((i) => data.getUint8(start + OFFSETS.weights + i));
    const [x = 0, y = 0, z = 0] = [0, 4, 8].map((axis) =>
      data.getFloat32(start + OFFSETS.position + axis, true),
    );
    return {
      at: [x, y, z] as Vec3,
      bone: data.getUint8(start + OFFSETS.bones + weights.indexOf(Math.max(...weights))),
      // The picture of a face changes with the mood (renderer.ts).
      face: data.getUint8(start + OFFSETS.kind + 1) >= model.faces,
    };
  });
}

/** The whole face as it is on the screen, down to the chin. */
export function wholeFace(model: Look3Model, view: View, name: string, rows: Float32Array): Box {
  const points = cornersOf(model, name)
    .filter(({ face }) => face)
    .map(({ at, bone }) => view(pointOn(rows, bone, at)));
  return boxOf(points);
}

export const boxOf = (points: ReadonlyArray<{ x: number; y: number }>): Box => ({
  left: Math.min(...points.map(({ x }) => x)),
  right: Math.max(...points.map(({ x }) => x)),
  top: Math.min(...points.map(({ y }) => y)),
  bottom: Math.max(...points.map(({ y }) => y)),
});

/** Who is drawn, and where on the floor. */
export const standing = (model: Look3Model, drawn: ReadonlyArray<Drawn3>) => {
  const people = new Map([...model.people].map(([name, { part }]) => [part, name]));
  return drawn.flatMap(({ part, rows }) => {
    const name = people.get(part);
    const [, , , x = 0, , , , , , , , back = 0] = rows;
    return name ? [{ name, rows, x, y: -back }] : [];
  });
};
