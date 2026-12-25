import { inOut } from "@laris/renderer/easing";
import type { ModelNode } from "./glb";
import {
  add,
  compose,
  mix,
  multiply,
  multiplyTurns,
  NO_MOVE,
  NO_SCALE,
  NO_TURN,
  turnAround,
} from "./math";
import type { Mat4, Quat, Vec3 } from "./math";

// What a part does on top of how it stands in Blender.
export type Pose = {
  readonly move?: Vec3;
  readonly turn?: Quat;
  readonly scale?: Vec3;
  // How much of a shadow is left, from 0 to 1.
  readonly fade?: number;
};
export type Poses = ReadonlyMap<string, Pose>;

export const ITEMS = ["Egg", "Noodles", "Soap", "SoySauce"];
export const HOP_SECONDS = 0.45;

const STILL: Poses = new Map();

const RIGHT: Vec3 = [1, 0, 0];
const UP: Vec3 = [0, 1, 0];
const FRONT: Vec3 = [0, 0, 1];
const degrees = (angle: number) => (angle * Math.PI) / 180;
// As in the design, a positive angle turns clockwise on the screen.
const clockwise = (angle: number) => turnAround(FRONT, -degrees(angle));

// Ibu comes from behind the left wall, walks behind the counter, then steps up to it.
const WALK_FROM = -2.3;
const WALK_BEHIND = -0.6;
const WALK_SECONDS = 1.7;
const ARRIVED = 2.3;
const STEPS = 5;
const WAVE_EVERY = 8;
const WAVE_SECONDS = 2.7;

// 0 before `from`, 1 after `to`, and smooth between them.
const ramp = (time: number, from: number, to: number) =>
  inOut(Math.min(1, Math.max(0, (time - from) / (to - from))));

const wave = (time: number, period: number) => Math.sin((time * 2 * Math.PI) / period);

function addIbu(poses: Map<string, Pose>, time: number) {
  const walked = ramp(time, 0, WALK_SECONDS);
  const stepped = ramp(time, WALK_SECONDS - 0.1, ARRIVED);
  const facing = ramp(time, WALK_SECONDS - 0.5, ARRIVED - 0.1);
  const step = walked * STEPS * Math.PI;
  const move: Vec3 = [
    mix(WALK_FROM, 0, walked),
    Math.abs(Math.sin(step)) * 0.04,
    mix(WALK_BEHIND, 0, stepped),
  ];
  poses.set("Ibu", {
    move,
    turn: multiplyTurns(
      clockwise(Math.sin(step) * 2.5),
      turnAround(UP, degrees(50 * (1 - facing))),
    ),
  });
  poses.set("Shadow_Ibu", { move: [move[0], 0, move[2]] });
  poses.set("Ibu_Body", { scale: [1, 1 + 0.007 * (1 + wave(time, 3.2)), 1] });

  // The hands hang while walking, and come up before they reach the counter.
  const hanging = 75 * (1 - ramp(time, WALK_SECONDS - 0.6, WALK_SECONDS));
  const sinceArrival = time - ARRIVED;
  const waving = sinceArrival < 0 ? 0 : sinceArrival % WAVE_EVERY;
  const raised = ramp(waving, 0.3, 0.7) * (1 - ramp(waving, WAVE_SECONDS, WAVE_SECONDS + 0.4));
  const swing = clockwise(raised * (9 + 9.5 * wave(waving, 0.7)));
  poses.set("Ibu_Forearm_R", { turn: turnAround(RIGHT, degrees(hanging)) });
  poses.set("Ibu_Forearm_L", {
    turn: multiplyTurns(swing, turnAround(RIGHT, degrees(hanging - 105 * raised))),
  });
  poses.set("Ibu_Arm_L", { turn: turnAround(RIGHT, degrees(-10 * raised)) });
  poses.set("Ibu_Head", { turn: clockwise(4 * raised) });
  poses.set("Shadow_Forearm_R", { fade: stepped });
  poses.set("Shadow_Forearm_L", { fade: stepped * (1 - raised) });
}

function addHop(poses: Map<string, Pose>, item: string, passed: number) {
  const height = Math.sin(passed * Math.PI);
  // Taller on the way up, flatter on the way down.
  const tall = 1 + 0.1 * Math.sin(passed * 2 * Math.PI);
  const wide = 1 / Math.sqrt(tall);
  poses.set(item, { move: [0, 0.15 * height, 0], scale: [wide, tall, wide] });
  const small = 1 - 0.25 * height;
  poses.set(`Shadow_${item}`, { scale: [small, 1, small], fade: 1 - 0.45 * height });
}

// `time` and the starts of the hops are in seconds since the page was shown. `still` is reduced
// motion: everything stands as in Blender, with Ibu at the counter.
export function posesAt(time: number, hops: ReadonlyMap<string, number>, still: boolean): Poses {
  if (still) {
    return STILL;
  }
  const poses = new Map<string, Pose>();
  addIbu(poses, time);
  poses.set("Oyen_Tail", { turn: clockwise(2 + 7 * wave(time, 2.4)) });
  poses.set("Sachets_Pink", { turn: clockwise(1.6 * wave(time, 4)) });
  poses.set("Sachets_Green", { turn: clockwise(1.6 * wave(time + 0.6, 4)) });
  for (const [item, start] of hops) {
    const passed = (time - start) / HOP_SECONDS;
    if (passed >= 0 && passed < 1) {
      addHop(poses, item, passed);
    }
  }
  return poses;
}

// The place of every node in the world, in the order of `nodes`.
export function worldsOf(nodes: ReadonlyArray<ModelNode>, poses: Poses): ReadonlyArray<Mat4> {
  const worlds: Array<Mat4> = [];
  for (const { name, parent, translation, rotation, scale } of nodes) {
    const { move = NO_MOVE, turn = NO_TURN, scale: stretch = NO_SCALE } = poses.get(name) ?? {};
    const local = compose(add(translation, move), multiplyTurns(turn, rotation), [
      scale[0] * stretch[0],
      scale[1] * stretch[1],
      scale[2] * stretch[2],
    ]);
    const above = parent === undefined ? undefined : worlds[parent];
    worlds.push(above ? multiply(above, local) : local);
  }
  return worlds;
}
