// World 6: the shop of a city of design/3d/warung-look-3/scripts/branch3.py, the same for all four.
// The counter and the station are the market's, and the table is the bakery's.
import { present } from "../present";
import { BAKERY } from "./bakery-place";
import { HYPERMARKET } from "./hypermarket-place";
import { MARKET } from "./market-place";
import type { Place } from "./places";

export const BRANCH: Place = {
  ...MARKET,
  site: {
    // The walls reach about 4.1 high.
    still: { min: [-8, 0, -11.5], max: [7, 4.2, 4] },
    moving: HYPERMARKET.site.moving,
    lamp: [0.8, 1.33, -2.34],
    shop: [-0.9, 1.25, -0.2],
  },
  // There is no door: they come from the left, before the shelf and the back wall.
  queue: [
    { at: [-3.12, 0.18], turn: 38 },
    { at: [-2.8, 1.3], turn: 26 },
    { at: [-2.4, 1.9], turn: 14 },
    { at: [-3.9, 1.6], turn: 30 },
  ],
  enters: { at: [-6.3, 1.6], turn: 90 },
  home: [-3.2, 1.1],
  table: present(BAKERY.table, "the table"),
  // Further from the queue than the bakery has it, or a puppet goes through a head there.
  leaving: [MARKET.station.at, [-2.3, -0.9], [-5.3, -0.9]],
  // The belt and its goods are on the page.
  trays: undefined,
  goods: {},
  stroll: [],
  blind: "Blind",
  view: { day: "View_Day", evening: "View_Evening" },
  pairs: present(HYPERMARKET.pairs, "the twins"),
  hands: present(HYPERMARKET.hands, "the larger hands"),
  carries: ["Dalang", "Konten", "Cilik"],
  looks: {
    ...HYPERMARKET.looks,
    syal: "Syal",
    dalang: "Dalang",
    selancar: "Selancar",
    konten: "Konten",
    cilik: "Cilik",
  },
};

// Jakarta opens with the name of the shop under cloths. Only jakarta.glb has these parts.
export const JAKARTA: Place = {
  ...BRANCH,
  shopSign: {
    board: "Sign",
    cloths: [
      ["Cloth_Laris", 1.71],
      ["Cloth_Manis", 1.71],
      ["Cloth_Jakarta", 1.38],
    ],
    counter: "Sign_Counter",
    foot: { at: [-1.36, 1.66], up: 0.97 },
  },
};
