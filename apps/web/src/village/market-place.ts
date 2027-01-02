// World 2: the market of design/3d/warung-look-3/scripts/market3.py.
import { slots } from "./places";
import type { Place } from "./places";

export const MARKET: Place = {
  site: {
    still: { min: [-8, 0, -9], max: [7, 2.6, 3.5] },
    moving: { min: [-7.5, 0, -6], max: [5, 1.6, 2] },
    // Over the cake stand and in the stall.
    lamp: [0.55, 1.9, -6.3],
    shop: [0.3, 1.25, -0.4],
  },
  station: { at: [-1.92, -0.36], turn: 26 },
  // Along the open left side of the stall, so that no hat covers a face.
  queue: [
    { at: [-3.12, 0.18], turn: 38 },
    { at: [-2.8, 1.3], turn: 26 },
    { at: [-2.4, 2.4], turn: 14 },
    { at: [-3.8, 2.9], turn: 30 },
  ],
  enters: { at: [-6.3, 4.4], turn: 90 },
  leaving: [
    [-1.92, -0.36],
    [-2.25, -1.4],
    [-5.3, -1.6],
  ],
  // At the bag that is handed over.
  tala: { at: [0.62, 0.52], turn: -10 },
  // On the side of the customer, so that the tails of her bubbles end at her and not at the child.
  nenek: { at: [0, 1.02], turn: -12 },
  // Only a step forward, so that her bubbles have the room between the customer and her.
  helping: [
    [0, 1.02],
    [-0.01, 0.8],
  ],
  // Past the crate at the left.
  home: [-2.4, 1.2],
  change: { note: [-1.25, -0.15] },
  // Between the stall and the stands behind it.
  stroll: [
    [7.4, 4.75],
    [3, 5.1],
    [-2, 4.9],
    [-7.4, 5.2],
  ],
  // Right of the note and of the bag that the customer gets.
  trays: { few: slots(2, -0.72, 0.6), many: slots(2, -0.72, 0.6), size: 1.09 },
  bag: { waits: [0.62, -0.1], given: [-1.04, 0.15], packs: [0.62, -0.1] },
  looks: {
    kid: "Kid",
    ibu: "Ibu",
    bapak: "Bapak",
    ojek: "Ojek",
    koki: "Koki",
    tante: "Tante",
    kakek: "Kakek",
    adik: "Adik",
  },
  goods: {
    banana: { part: "Pisang", size: 1 },
    fish: { part: "Ikan", size: 1 },
    coconut: { part: "Kelapa", size: 1 },
    corn: { part: "Jagung", size: 1 },
    carrot: { part: "Wortel", size: 1 },
    tomato: { part: "Tomat", size: 1 },
    chili: { part: "Cabai", size: 1 },
  },
};
