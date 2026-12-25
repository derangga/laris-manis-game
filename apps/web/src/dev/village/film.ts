// The film of design/3d/warung-look-3/scripts/film.py: who is where at a frame, so that the game's
// picture can be compared with Blender's. Places are Blender's, with y away from the camera.
import { compose, mix, turnAround } from "@laris/renderer/3d/math";
import type { Look3Model } from "@laris/renderer/look3/model";
import { bend, mixStances, rowsOf, stanceAt } from "@laris/renderer/look3/moves";
import type { Stance } from "@laris/renderer/look3/moves";
import type { Drawn3, Mood } from "@laris/renderer/look3/renderer";
import { present } from "../../present";
import {
  basketOn,
  facing,
  heading,
  oyenOf,
  partOf,
  ramp,
  sized,
  standAt,
} from "../../village/figures";
import type { Spot } from "../../village/figures";
import { COUNTER, slotsFor, TRAY } from "../../village/places";

export const END = 300;

type Walk = {
  readonly way: ReadonlyArray<Spot>;
  readonly from: number;
  readonly to: number;
  // How they stand at the end, in degrees.
  readonly turn?: number;
};
type Act = { readonly move: string; readonly at: number; readonly frames: number };
type Role = {
  readonly stands: "Idle" | "Counter";
  readonly place: Spot;
  readonly turn: number;
  readonly walks?: ReadonlyArray<Walk>;
  readonly acts?: ReadonlyArray<Act>;
  // From each of these frames on.
  readonly moods: ReadonlyArray<readonly [frame: number, mood: Mood]>;
};

const WAY: ReadonlyArray<Spot> = [
  [3.25, 5],
  [3.15, 3.75],
  [3.4, 2.3],
  [3.3, 0.9],
  [3.2, -0.3],
  [3.8, -1.1],
];
const wave = (at: number): Act => ({ move: "Wave", at, frames: 48 });

const ROLES = {
  Ibu: {
    stands: "Idle",
    place: [-1.92, -0.36],
    turn: 26,
    walks: [
      {
        way: [
          [-5.6, -1.25],
          [-3, -1.05],
          [-1.92, -0.36],
        ],
        from: -4,
        to: 72,
        turn: 26,
      },
      {
        way: [
          [-1.92, -0.36],
          [-1.55, -1.5],
          [3.6, -1.75],
        ],
        from: 232,
        to: 340,
      },
    ],
    acts: [{ move: "Ask", at: 86, frames: 44 }, { move: "Pay", at: 138, frames: 38 }, wave(182)],
    moods: [
      [1, "calm"],
      [50, "blink"],
      [54, "calm"],
      [88, "happy"],
      [126, "calm"],
      [140, "happy"],
      [170, "calm"],
      [180, "happy"],
    ],
  },
  Kid: {
    stands: "Idle",
    place: [-2.72, -0.66],
    turn: 30,
    walks: [
      {
        way: [
          [-6.7, -1.35],
          [-3.7, -1.2],
          [-2.72, -0.66],
        ],
        from: 2,
        to: 86,
        turn: 30,
      },
      {
        way: [
          [-2.72, -0.66],
          [-1.92, -0.36],
        ],
        from: 246,
        to: 266,
        turn: 26,
      },
    ],
    moods: [
      [1, "calm"],
      [40, "blink"],
      [44, "calm"],
      [107, "blink"],
      [111, "calm"],
      [246, "happy"],
    ],
  },
  Bapak: {
    stands: "Idle",
    place: [-3.5, -0.42],
    turn: 34,
    walks: [
      {
        way: [
          [-7.6, -1.2],
          [-4.5, -1],
          [-3.5, -0.42],
        ],
        from: 4,
        to: 88,
        turn: 34,
      },
      {
        way: [
          [-3.5, -0.42],
          [-2.72, -0.66],
        ],
        from: 254,
        to: 274,
        turn: 30,
      },
    ],
    moods: [
      [1, "calm"],
      [64, "blink"],
      [68, "calm"],
    ],
  },
  Tala: {
    stands: "Counter",
    place: [0.42, 0.52],
    turn: -6,
    acts: [wave(24), wave(190)],
    moods: [
      [1, "calm"],
      [22, "happy"],
      [72, "calm"],
      [118, "blink"],
      [122, "calm"],
      [150, "happy"],
      [236, "calm"],
    ],
  },
  Villager_1: {
    stands: "Idle",
    place: [3, 3.1],
    turn: 24,
    walks: [{ way: [...WAY, [6.9, -1.25]], from: -40, to: 150 }],
    moods: [[1, "happy"]],
  },
  Villager_2: {
    stands: "Idle",
    place: [3.55, 2.75],
    turn: 14,
    walks: [{ way: [...WAY, [6.1, -1.25]], from: -20, to: 154 }],
    moods: [[1, "happy"]],
  },
  Villager_3: { stands: "Idle", place: [-5.15, 1.5], turn: 62, moods: [[1, "calm"]] },
} satisfies Record<string, Role>;

function walked({ way, from, to, turn }: Walk, frame: number) {
  const lengths = way.slice(1).map(([x, y], i) => {
    const [px, py] = present(way[i], "a spot");
    return Math.hypot(x - px, y - py);
  });
  const total = lengths.reduce((sum, length) => sum + length, 0);
  let start = from;
  for (const [i, length] of lengths.entries()) {
    const end = start + ((to - from) * length) / total;
    const a = present(way[i], "a spot");
    const b = present(way[i + 1], "a spot");
    if (frame <= end || i === lengths.length - 1) {
      const t = ramp(frame, start, end);
      const now = heading(a, b);
      const next = way[i + 2];
      const then = next ? heading(b, next) : (turn ?? now);
      // Turns around each corner over a few frames.
      const around = ramp(frame, end - 5, end + (next ? 0 : 5));
      return {
        spot: [mix(a[0], b[0], t), mix(a[1], b[1], t)] as Spot,
        turn: mix(now, then, around),
      };
    }
    start = end;
  }
  return { spot: present(way.at(-1), "a spot"), turn: turn ?? 0 };
}

/** Everything that is not part of the still world. */
export function thingsAt(model: Look3Model, frame: number): Array<Drawn3> {
  const things: Array<Drawn3> = [];
  for (const [name, role] of Object.entries<Role>(ROLES)) {
    const { part: body, scale } = present(model.people.get(name), name);
    let { place: spot, turn } = role;
    // Everyone breathes at another moment.
    const offset = name.length * 13;
    const stance: Stance = stanceAt(model, role.stands, frame + offset, true);
    for (const walk of role.walks ?? []) {
      if (frame < walk.from) {
        continue;
      }
      ({ spot, turn } = walked(walk, frame));
      const how = Math.min(
        ramp(frame, walk.from - 5, walk.from),
        1 - ramp(frame, walk.to - 5, walk.to),
      );
      if (how > 0) {
        mixStances(
          stance,
          stanceAt(model, "Walk", (frame - walk.from) * (20 / 19), true),
          how,
          stance,
        );
      }
    }
    for (const { move, at, frames } of role.acts ?? []) {
      const how = Math.min(ramp(frame, at, at + 6), 1 - ramp(frame, at + frames - 6, at + frames));
      if (how > 0) {
        mixStances(stance, stanceAt(model, move, frame - at), how, stance);
      }
    }
    const rows = bend(model, stance, standAt(spot, turn, scale));
    const mood = role.moods.findLast(([from]) => frame >= from)?.[1] ?? "calm";
    things.push({ part: body, rows, mood, moves: true });
    if (name === "Ibu") {
      things.push(basketOn(model, rows));
    }
  }
  const slots = slotsFor(3);
  things.push(
    ...slots.map(([x, y]) => ({
      part: partOf(model, "Tray"),
      rows: rowsOf(compose([x, COUNTER, -y], facing(0), sized(1))),
    })),
  );
  if (frame >= 92 && frame < 168) {
    for (const [i, name] of ["SoySauce", "Noodles", "Soap"].entries()) {
      const size = [1, 1.28, 1.12][i] ?? 1;
      const turned = i === 1 ? turnAround([1, 0, 0], (-14 * Math.PI) / 180) : facing(0);
      things.push({
        part: partOf(model, name),
        rows: rowsOf(compose([present(slots[i], "a tray")[0], TRAY, 0.1], turned, sized(size))),
        moves: true,
      });
    }
  }
  things.push(...oyenOf(model, frame / 24));
  return things;
}
