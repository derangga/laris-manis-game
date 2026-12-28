// World 4: the minimarket of design/3d/warung-look-3/scripts/minimarket3.py. The counter and the one
// queue stand as in the market, and the table as in the bakery.
import { present } from "../present";
import { BAKERY, TABLE_LEAVING } from "./bakery-place";
import { MARKET } from "./market-place";
import type { Place, Stand } from "./places";
import type { Spot } from "./figures";

const STATION = MARKET.station;
// In the aisle in front of the counter, turned to it and to the player.
const RIGHT: Stand = { at: [-0.95, -0.7], turn: -20 };
const OTHER: Stand = { at: [-3.12, 0.18], turn: 38 };
const BEHIND: Stand = { at: [-2.8, 1.75], turn: 26 };

// Around the left end of the counter, and along the aisle from left to right, in front of whoever
// stands at the station.
const CORNER: Spot = [-1.6, -0.85];
const AISLE: ReadonlyArray<Spot> = [
  [-3.1, -0.6],
  [-2.2, -1.3],
];
// One who comes in from the left to the station passes behind the place beside an order.
const BACK: Spot = [-2.6, 1];
// Just behind the place beside an order.
const ABOVE: Spot = [-3.1, 1];
// Where the counter begins.
const COUNTER_END = -1.53;
// Above the aisle: out from the station, clear of the one who comes in along it.
const HIGH: Spot = [-3.1, 0.2];
// Whoever goes out to the right walks along the front.
const FRONT: Spot = [-0.6, -1.6];

const EXITS = { exitLeft: [-4.8, -1], exitRight: [2.2, -1.7] } as const;
const STANDS = { left: STATION, right: RIGHT, other: OTHER, behind: BEHIND };

const fromAisle = ([x, y]: Spot, back: ReadonlyArray<Spot>): ReadonlyArray<Spot> =>
  x > -2.2 && y < -0.5 ? back : [];

// Round the end of the counter from the aisle, and behind whoever waits from the left.
function toStation([x, y]: Spot): ReadonlyArray<Spot> {
  if (x > COUNTER_END) {
    return [CORNER];
  }
  return x < -3.3 && y > 0.5 ? [BACK] : [];
}

function way(from: Spot, to: keyof typeof STANDS | keyof typeof EXITS): ReadonlyArray<Spot> {
  const [x, y] = from;
  // One who steps up from the back goes the whole aisle, clear of the station.
  const onwards = AISLE.filter(([at]) => at > x || y > 1);
  const back = AISLE.toReversed().filter(([at]) => at < x);
  switch (to) {
    case "left":
      return [from, ...toStation(from), STATION.at];
    case "right":
      return [from, ...(x < COUNTER_END ? onwards : []), RIGHT.at];
    case "other":
      // One from the left comes down from behind, as whoever gave up there goes out below.
      return [from, ...(x < -3.5 ? [ABOVE] : fromAisle(from, back)), OTHER.at];
    case "behind":
      return [from, BEHIND.at];
    case "exitLeft": {
      // Those who wait go straight, and one at the station goes above the aisle. All others go out
      // in front of whoever comes in.
      if (y > -0.2) {
        return [from, [-5.2, y - (y > 1 ? 0.15 : 0)]];
      }
      if (y > -0.5 && x <= COUNTER_END) {
        return [from, ...[HIGH].filter(([at]) => at < x), [-5.2, HIGH[1]]];
      }
      const through: ReadonlyArray<Spot> = x > COUNTER_END ? back : [[-3.6, -0.7]];
      return [from, ...through.filter(([at]) => at < x), EXITS.exitLeft];
    }
    case "exitRight": {
      const through = x < COUNTER_END ? onwards.slice(-1) : [];
      return [from, ...through, ...(x < FRONT[0] ? [FRONT] : []), EXITS.exitRight];
    }
  }
}

export const MINIMARKET: Place = {
  ...MARKET,
  site: {
    still: { min: [-8, 0, -9], max: [7, 2.6, 4] },
    moving: { min: [-7.5, 0, -6], max: [5, 1.6, 2] },
    lamp: [-2.17, 1.5, -5.24],
    shop: [-0.9, 1.25, -0.2],
  },
  // As over the bakery's: the child counts on it, as a part of the page.
  table: present(BAKERY.table, "the table"),
  leaving: TABLE_LEAVING,
  // The belt and its goods are on the page.
  trays: undefined,
  goods: {},
  stroll: [],
  blind: "Shutter",
  view: { day: "View_Day", evening: "View_Evening" },
  holiday: { stage: "4-4", dusk: 0.5, flags: "Flags", sign: "Libur", lower: 0.36 },
  queues: {
    stands: STANDS,
    // All past the left edge of the picture. The left one comes behind and the right one in front,
    // along the aisle, so that their ways do not cross.
    enters: { left: [-4.8, 1], right: [-4.8, -1], other: [-4.8, 1], behind: [-5.8, 2.9] },
    exits: EXITS,
    way,
  },
  looks: {
    ...MARKET.looks,
    pos: "Pos",
    guru: "Guru",
    kribo: "Kribo",
    satpam: "Satpam",
    dino: "Dino",
    lari: "Lari",
    koper: "Koper",
    pantai: "Pantai",
  },
};
