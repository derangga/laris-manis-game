// How a thing of the village stands somewhere. A spot is on the ground, as in Blender: x to the
// right and y away from the camera. A turn is in degrees, and 0 faces the camera.
import {
  compose,
  mix,
  mixTurns,
  multiplyTurns,
  NO_TURN,
  turnAround,
} from "@laris/renderer/3d/math";
import type { Mat4, Quat, Vec3, Vec4 } from "@laris/renderer/3d/math";
import type { Look3Model } from "@laris/renderer/look3/model";
import { bend, mixStances, pointOn, rowsOf, stanceAt } from "@laris/renderer/look3/moves";
import type { Stance } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { present } from "../present";

export type Spot = readonly [x: number, y: number];

export const facing = (degrees: number): Quat => turnAround([0, 1, 0], (degrees * Math.PI) / 180);
export const sized = (size: number): Vec3 => [size, size, size];
export const standAt = ([x, y]: Spot, turn: number, size: number, height = 0): Mat4 =>
  compose([x, height, -y], facing(turn), sized(size));

// The turn that faces from one spot to another.
export const heading = ([ax, ay]: Spot, [bx, by]: Spot) =>
  (Math.atan2(bx - ax, ay - by) * 180) / Math.PI;

export const ramp = (value: number, from: number, to: number) =>
  Math.min(1, Math.max(0, (value - from) / (to - from)));

export const partOf = ({ parts }: Look3Model, name: string) => present(parts.get(name), name);

export const camerasOf = ({ cameras }: Look3Model) => ({
  wide: present(cameras.get("Look_Wide"), "the wide camera"),
  count: present(cameras.get("Look_Count"), "the close camera"),
});

// How far along the lower arm the basket hangs.
const BASKET_AT = 0.62;

/** Where the basket is that hangs straight down from the left arm of a bent body. */
export function basketAt({ bones }: Look3Model, rows: Float32Array): Vec3 {
  const arm = bones.findIndex(({ name }) => name === "forearm.L");
  const { head } = present(bones[arm], "an arm");
  const hand = present(bones[arm + 1], "a hand").head;
  const [x, y, z] = pointOn(rows, arm, [
    mix(head[0], hand[0], BASKET_AT),
    mix(head[1], hand[1], BASKET_AT),
    mix(head[2], hand[2], BASKET_AT),
  ]);
  return [x + 0.03, y - 0.285, z];
}

export const basketOn = (model: Look3Model, rows: Float32Array): Drawn3 => ({
  part: partOf(model, "Basket"),
  rows: rowsOf(compose(basketAt(model, rows), facing(20), sized(1))),
  moves: true,
});

// The hand of the standing body: where the fingers point, and where the thumb is.
const FINGERS: Vec3 = [0.561, -0.828, 0];
const THUMB: Vec3 = [0, 0, 1];
// The middle of the held note from the wrist. It lies between the thumb and the first finger, so that
// the thumb is in front of it and the fingers are behind it.
const NOTE_ALONG = 0.128;
const NOTE_ASIDE = 0.0455;
// The arm stretches out straight. The wrist turns the thumb to the camera, and the note with it.
const WRIST = multiplyTurns(turnAround(THUMB, 0.4), turnAround(FINGERS, 0.6));

// The same arm, the palm up and empty.
export const OPEN_WRIST = multiplyTurns(turnAround(THUMB, 0.2), turnAround(FINGERS, -1.2));

/** Turns the hand that is held out, in a stance. */
export function turnWrist({ bones }: Look3Model, stance: Stance, how: number, wrist = WRIST) {
  const at = bones.findIndex(({ name }) => name === "hand.L") * 4;
  const [x = 0, y = 0, z = 0, w = 1] = stance.subarray(at, at + 4);
  stance.set(multiplyTurns([x, y, z, w], mixTurns(NO_TURN, wrist, how)), at);
}

// From the middle of a note to the end that is pinched.
const PINCH = 0.1;

/** The middle of the note in the hand of a bent body, and the note itself. */
export function noteIn(
  model: Look3Model,
  rows: Float32Array,
  // "Note", or the one with its number.
  name = "Note",
  // A later note of a fan is turned about its pinched end and moved `aside`, and lies `behind` the
  // first. A larger hand holds it further out.
  { turn = 0, aside = 0, behind = 0, hand: size = 1 } = {},
) {
  const hand = model.bones.findIndex(({ name }) => name === "hand.L");
  const [x, y, z] = present(model.bones[hand], "a hand").head;
  const [fx, fy] = FINGERS;
  // Along the note, and across it, both as the standing hand has them.
  const along: Vec3 = [
    fx * Math.cos(turn) - fy * Math.sin(turn),
    fy * Math.cos(turn) + fx * Math.sin(turn),
    0,
  ];
  const across: Vec3 = [-along[1], along[0], 0];
  const out = NOTE_ALONG * size - PINCH;
  const middle: Vec3 = [
    x + fx * out + along[0] * PINCH - fy * aside,
    y + fy * out + along[1] * PINCH + fx * aside,
    z + NOTE_ASIDE * size - behind,
  ];
  const at = pointOn(rows, hand, middle);
  const axis = (a: number, b: number, c: number): Vec4 => {
    const to = pointOn(rows, hand, [middle[0] + a, middle[1] + b, middle[2] + c]);
    return [to[0] - at[0], to[1] - at[1], to[2] - at[2], 0];
  };
  // Its long side goes along the fingers, and its front looks to the thumb.
  const note: Drawn3 = {
    part: partOf(model, name),
    rows: rowsOf([axis(...along), axis(...across), axis(0, 0, 1), [...at, 1]]),
    moves: true,
  };
  return { at, note };
}

/** Oyen on the counter. */
export function oyenOf(model: Look3Model, seconds: number): Array<Drawn3> {
  const { position, rotation, scale } = present(model.places.get("Oyen"), "Oyen");
  // His tail lies on the counter, so it sweeps along it and does not go up and down.
  const swing = turnAround([0, 1, 0], 0.12 * Math.sin(seconds * 2.6));
  const rowsWith = (turn: Quat) => rowsOf(compose(position, turn, sized(scale)));
  return [
    { part: partOf(model, "Oyen"), rows: rowsWith(rotation) },
    { part: partOf(model, "Oyen_Tail"), rows: rowsWith(multiplyTurns(rotation, swing)) },
  ];
}

export type Act = {
  readonly move: string;
  readonly frame: number;
  readonly how: number;
  readonly repeats?: boolean;
  // With the left and the right arm the other way around.
  readonly mirror?: boolean;
  // Of "Pay", in place of the wrist that shows the money.
  readonly wrist?: Quat;
  // Of "Pay": the arm swings forward on its way, around the corner of the market's counter.
  readonly swing?: boolean;
  // Only the left arm does it, and the rest goes on as it was. `lift` raises it from the shoulder,
  // in radians.
  readonly arm?: boolean;
  readonly lift?: number;
};

const LEFT_ARM = new Set(["upper_arm.L", "forearm.L", "hand.L"]);

// How far forward, in radians, half of the way.
const SWING = 0.5;
function swingArm({ bones }: Look3Model, stance: Stance, how: number) {
  const at = bones.findIndex(({ name }) => name === "upper_arm.L") * 4;
  const [x = 0, y = 0, z = 0, w = 1] = stance.subarray(at, at + 4);
  const forward = turnAround([1, 0, 0], -SWING * Math.sin(Math.PI * how));
  stance.set(multiplyTurns(forward, [x, y, z, w]), at);
}

function raiseArm({ bones }: Look3Model, stance: Stance, angle: number) {
  const at = bones.findIndex(({ name }) => name === "upper_arm.L") * 4;
  const [x = 0, y = 0, z = 0, w = 1] = stance.subarray(at, at + 4);
  stance.set(multiplyTurns(turnAround([0, 0, 1], angle), [x, y, z, w]), at);
}

const otherSide = (name: string) =>
  name.replace(/\.([LR])$/, (_, side) => (side === "L" ? ".R" : ".L"));

/** A stance as in a mirror: what the left arm did, the right one does. */
export function mirrored({ bones }: Pick<Look3Model, "bones">, stance: Stance): Stance {
  const into = stance.slice();
  for (const [i, { name }] of bones.entries()) {
    const from = bones.findIndex((bone) => bone.name === otherSide(name)) * 4;
    const [x = 0, y = 0, z = 0, w = 1] = stance.subarray(from, from + 4);
    into.set([x, -y, -z, w], i * 4);
  }
  // The hips move the other way too.
  into[bones.length * 4] = -(stance[bones.length * 4] ?? 0);
  return into;
}

// The player behind the counter: Bimo in a model that he was added to, and else Tala.
export const childIn = ({ people }: Pick<Look3Model, "people">) =>
  people.has("Bimo") ? "Bimo" : "Tala";
// Both players rest their hands on the counter.
export const restOf = (name: string) => (name === "Tala" || name === "Bimo" ? "Counter" : "Idle");

/** The matrices of a body that stands there and does these acts, the last one on top. */
export function pose(
  model: Look3Model,
  name: string,
  { at, turn }: { readonly at: Spot; readonly turn: number },
  frame: number,
  acts: ReadonlyArray<Act>,
): Float32Array {
  const { scale } = present(model.people.get(name), name);
  const stance: Stance = stanceAt(model, restOf(name), frame, true);
  for (const act of acts) {
    if (act.how > 0) {
      const into = act.arm ? stance.slice() : stance;
      const move = stanceAt(model, act.move, act.frame, act.repeats);
      mixStances(
        ...([stance, act.mirror ? mirrored(model, move) : move] as const),
        ...([act.how, into] as const),
      );
      if (act.move === "Pay") {
        turnWrist(model, into, act.how, act.wrist);
        if (act.swing) {
          swingArm(model, into, act.how);
        }
      }
      if (act.lift) {
        raiseArm(model, into, act.lift);
      }
      if (act.arm) {
        for (const [bone, { name }] of model.bones.entries()) {
          if (LEFT_ARM.has(name)) {
            stance.set(into.subarray(bone * 4, bone * 4 + 4), bone * 4);
          }
        }
      }
    }
  }
  return bend(model, stance, standAt(at, turn, scale));
}

// Each one blinks at a different moment.
export const blinks = (seconds: number, who: number) =>
  (((seconds + who * 1.7) % 4.6) + 4.6) % 4.6 < 0.14;
