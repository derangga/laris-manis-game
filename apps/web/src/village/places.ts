// Where everyone and everything of a shift stands in the village, and the ways between.
import { mix } from "@laris/renderer/3d/math";
import { present } from "../present";
import { heading, ramp } from "./figures";
import type { Spot } from "./figures";

export type Stand = { readonly at: Spot; readonly turn: number };

export const STATION: Stand = { at: [-1.92, -0.36], turn: 26 };
// The next one first, and last where they come from, past the left edge of the picture.
export const QUEUE: ReadonlyArray<Stand> = [
  { at: [-2.72, -0.66], turn: 30 },
  { at: [-3.5, -0.42], turn: 34 },
  { at: [-5.3, -0.42], turn: 90 },
];
// In front of those who wait.
export const LEAVING: ReadonlyArray<Spot> = [STATION.at, [-2.25, -1.4], [-5.3, -1.6]];
export const TALA: Stand = { at: [0.42, 0.52], turn: -6 };
// She waits behind Tala, and walks around her to help.
export const NENEK: Stand = { at: [0.95, 1], turn: -18 };
export const HELPING: ReadonlyArray<Spot> = [NENEK.at, [0.15, 1.12], [-0.26, 0.64]];
// From behind a house, through the gate and down the path, past the right edge of the picture.
export const STROLL: ReadonlyArray<Spot> = [
  [5.6, 9.3],
  [3.6, 8.4],
  [3.25, 5],
  [3.15, 3.75],
  [3.4, 2.3],
  [3.3, 0.9],
  [3.2, -0.3],
  [3.8, -1.1],
  [6.9, -1.25],
];

// The top of the counter, and of a tray on it.
export const COUNTER = 0.64;
export const TRAY = COUNTER + 0.012;
// As close as the tags of a small phone allow.
const SLOTS_APART = 0.47;
const slots = (count: number, first: number) =>
  Array.from({ length: count }, (_, i): Spot => [first + i * SLOTS_APART, -0.1]);
const FEW = slots(3, -1.09);
const MANY = slots(5, -1.15);
/** The trays for an order of this many items. */
export const slotsFor = (items: number) => (items > FEW.length ? MANY : FEW);
// The bag stands with Tala until the total is right, and then with the customer. The money that was
// taken lies where the bag stood.
export const BAG_WAITS: Spot = [0.62, -0.1];
export const BAG_GIVEN: Spot = [-1.37, -0.12];
// Five trays leave no room for it. It comes out when the total is right, behind the trays.
export const BAG_PACKS: Spot = [-0.2, 0.2];

// Around a corner they turn over this many meters.
const CORNER = 0.25;

export const lengthOf = (way: ReadonlyArray<Spot>) =>
  way.slice(1).reduce((sum, [x, y], i) => {
    const [px, py] = present(way[i], "a spot");
    return sum + Math.hypot(x - px, y - py);
  }, 0);

/** The spot `meters` along a way, and the turn of one who walks there. */
export function along(way: ReadonlyArray<Spot>, meters: number): Stand {
  let left = Math.max(0, meters);
  for (let i = 1; i < way.length; i++) {
    const from = present(way[i - 1], "a spot");
    const to = present(way[i], "a spot");
    const length = lengthOf([from, to]);
    const next = way[i + 1];
    if (left <= length || !next) {
      const t = Math.min(1, left / length);
      const now = heading(from, to);
      return {
        at: [mix(from[0], to[0], t), mix(from[1], to[1], t)],
        turn: next ? mix(now, heading(to, next), ramp(left, length - CORNER, length)) : now,
      };
    }
    left -= length;
  }
  throw new Error("A way needs two spots");
}

/** One who walked `done`, from 0 to 1, of a way: turns away from `start` and, to stay, toward `end`. */
export function walkOn(
  way: ReadonlyArray<Spot>,
  done: number,
  start: number,
  end?: number,
): Stand & { readonly meters: number } {
  const meters = done * lengthOf(way);
  const { at, turn } = along(way, meters);
  const off = mix(start, turn, ramp(done, 0, 0.15));
  return { at, turn: end === undefined ? off : mix(off, end, ramp(done, 0.7, 1)), meters };
}
