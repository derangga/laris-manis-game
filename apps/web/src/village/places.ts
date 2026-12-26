// Where everyone and everything of a shift stands in a world, and the ways between. World 1 is here,
// and what the worlds share.
import type { Look } from "@laris/game/customer";
import type { ItemKind } from "@laris/game/stages";
import { mix } from "@laris/renderer/3d/math";
import type { Site } from "@laris/renderer/look3/renderer";
import { present } from "../present";
import { heading, ramp } from "./figures";
import type { Spot } from "./figures";

export type Stand = { readonly at: Spot; readonly turn: number };
export type Place = {
  readonly site: Site;
  // Where the customer pays.
  readonly station: Stand;
  // The next one first, as many as the fullest stage has.
  readonly queue: ReadonlyArray<Stand>;
  // Where they come from, past the edge of the picture.
  readonly enters: Stand;
  readonly leaving: ReadonlyArray<Spot>;
  readonly tala: Stand;
  readonly nenek: Stand;
  // Her way to where she helps.
  readonly helping: ReadonlyArray<Spot>;
  // How far to the side those who wait walk as they go home.
  readonly home: Spot;
  // Where the note lies before the drawer opens, in a world with change.
  readonly change?: { readonly note: Spot };
  // The way of the people who stroll by.
  readonly stroll: ReadonlyArray<Spot>;
  // For up to three items, and for more. `size` is of a tray.
  readonly trays: {
    readonly few: ReadonlyArray<Spot>;
    readonly many: ReadonlyArray<Spot>;
    readonly size: number;
  };
  // Where the bag waits, where it stands with the customer, and where it comes out beside many trays.
  readonly bag: { readonly waits: Spot; readonly given: Spot; readonly packs: Spot };
  // The names in the model.
  readonly looks: Partial<Record<Look, string>>;
  // How large each good stands on its tray. One that leans does so back, in degrees.
  readonly goods: Partial<Record<ItemKind, Good>>;
};
type Good = { readonly part: string; readonly size: number; readonly lean?: number };

export const STATION: Stand = { at: [-1.92, -0.36], turn: 26 };
const QUEUE: ReadonlyArray<Stand> = [
  { at: [-2.72, -0.66], turn: 30 },
  { at: [-3.5, -0.42], turn: 34 },
];
const ENTERS: Stand = { at: [-5.3, -0.42], turn: 90 };
// In front of those who wait.
export const LEAVING: ReadonlyArray<Spot> = [STATION.at, [-2.25, -1.4], [-5.3, -1.6]];
export const TALA: Stand = { at: [0.42, 0.52], turn: -6 };
// She waits behind Tala, and walks around her to help.
export const NENEK: Stand = { at: [0.95, 1], turn: -18 };
export const HELPING: ReadonlyArray<Spot> = [NENEK.at, [0.15, 1.12], [-0.26, 0.64]];
// From behind a house, through the gate and down the path, past the right edge of the picture.
const STROLL: ReadonlyArray<Spot> = [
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
export const slots = (count: number, first: number, apart = SLOTS_APART) =>
  Array.from({ length: count }, (_, i): Spot => [first + i * apart, -0.1]);
const FEW = slots(3, -1.09);
const MANY = slots(5, -1.15);
const TRAYS = { few: FEW, many: MANY, size: 1 };
/** The trays for an order of this many items. */
export const slotsFor = (items: number, { few, many }: Place["trays"] = TRAYS) =>
  items > few.length ? many : few;
// The bag stands with Tala until the total is right, and then with the customer. The money that was
// taken lies where the bag stood.
const BAG_WAITS: Spot = [0.62, -0.1];
const BAG_GIVEN: Spot = [-1.37, -0.12];
// Five trays leave no room for it. It comes out when the total is right, behind the trays.
const BAG_PACKS: Spot = [-0.2, 0.2];

export const WARUNG: Place = {
  site: {
    still: { min: [-8, 0, -9], max: [7, 2.6, 3.5] },
    moving: { min: [-7.5, 0, -5], max: [5, 1.5, 2] },
    lamp: [-3.55, 2.1, -0.55],
    shop: [0.3, 1.25, -0.4],
  },
  station: STATION,
  queue: QUEUE,
  enters: ENTERS,
  leaving: LEAVING,
  tala: TALA,
  nenek: NENEK,
  helping: HELPING,
  home: [-2.6, 0],
  stroll: STROLL,
  trays: TRAYS,
  bag: { waits: BAG_WAITS, given: BAG_GIVEN, packs: BAG_PACKS },
  looks: { kid: "Kid", ibu: "Ibu", bapak: "Bapak" },
  goods: {
    egg: { part: "Egg", size: 1.25 },
    noodles: { part: "Noodles", size: 1.28, lean: -14 },
    soap: { part: "Soap", size: 1.12 },
    soySauce: { part: "SoySauce", size: 1 },
  },
};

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
