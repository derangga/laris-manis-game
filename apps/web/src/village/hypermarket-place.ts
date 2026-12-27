// World 5: the hypermarket of design/3d/warung-look-3/scripts/hypermarket3.py. The counter and the one
// queue stand as in the market, and the table as in the bakery.
import { present } from "../present";
import { BAKERY, TABLE_LEAVING } from "./bakery-place";
import { MARKET } from "./market-place";
import { MINIMARKET } from "./minimarket-place";
import type { Place } from "./places";

// The signs hang where the top bar has a gap, over the bubble of the customer.
const LOWER = 0;

export const HYPERMARKET: Place = {
  ...MARKET,
  site: {
    still: { min: [-8, 0, -11.5], max: [7, 3.7, 4] },
    moving: { min: [-7.5, 0, -6], max: [5, 1.6, 2] },
    lamp: [-0.9, 1.42, -5.5],
    shop: [-0.9, 1.25, -0.2],
  },
  table: present(BAKERY.table, "the table"),
  leaving: TABLE_LEAVING,
  // The belt and its goods are on the page.
  trays: undefined,
  goods: {},
  stroll: [],
  // Further than in the market, or one from the back of the queue would be gone while still in view.
  home: [-3.2, 1.5],
  blind: "Shutter",
  // Right of the note, and left of the big item.
  bag: { waits: MARKET.bag.waits, given: [-0.98, 0.18], packs: MARKET.bag.waits },
  big: { at: [-0.66, -0.1], parts: { kipas: "Kipas", penanak: "Penanak" } },
  view: { day: "View_Day", evening: "View_Evening" },
  sign: { part: "Buka", lower: LOWER },
  // The midnight sale: night outside, and as bright inside as by day.
  holiday: {
    stage: "5-4",
    dusk: 0,
    view: "View_Night",
    flags: "Bulbs",
    sign: "Obral",
    lower: LOWER,
  },
  pairs: { Kembar: { with: "Kembar_2", apart: 0.5, shift: [-0.21, -0.18] } },
  hands: { Kuat: 1.6 },
  looks: {
    ...MINIMARKET.looks,
    kupon: "Kupon",
    kembar: "Kembar",
    gamer: "Gamer",
    kuat: "Kuat",
    piyama: "Piyama",
  },
};
