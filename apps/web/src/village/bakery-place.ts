// World 3: the bakery of design/3d/warung-look-3/scripts/bakery3.py. The counter and the people stand
// as in the market.
import { MARKET } from "./market-place";
import type { Place } from "./places";

// Behind a work table: near the queue, or the table would hide all but their hair.
export const TABLE_LEAVING: Place["leaving"] = [MARKET.station.at, [-2.3, -0.6], [-5.3, -0.6]];

export const BAKERY: Place = {
  ...MARKET,
  site: {
    still: { min: [-8, 0, -9.5], max: [7, 3.5, 3.5] },
    moving: MARKET.site.moving,
    lamp: [-1.32, 1.6, -2.85],
    shop: [0.3, 1.25, -0.4],
  },
  // Its far edge. The child counts and packs on it, as a part of the page.
  table: { y: -1.95, up: 1.345 },
  // The way of the market goes through this room.
  stroll: [],
  trays: undefined,
  goods: {},
  leaving: TABLE_LEAVING,
  // Beside the basket of buns, and then clear of the closed boxes.
  bag: { waits: MARKET.bag.waits, given: [-0.25, 0.15], packs: MARKET.bag.waits },
  boxes: [-1.07, 0.13],
  cake: { stage: "3-4", at: [-0.62, -0.1] },
  blind: "Blind",
  looks: {
    ...MARKET.looks,
    pos: "Pos",
    guru: "Guru",
    kribo: "Kribo",
    mempelai: "Mempelai",
    pengantin: "Pengantin",
  },
};
