// World 2. Loaded only with import(), so nothing here is in the first download. What only the flat
// look draws is in market-drawings.ts.
import { marketBadge } from "@laris/art/market-badge";
import { marketClosedSign } from "@laris/art/market-sign";
import { PASAR_BADGE } from "../badge/pasar";
import { m } from "../paraglide/messages.js";
import { change } from "./change/change";
import "../sound/market";
import { setTempo } from "../sound/sound";
import { preloadSharp } from "../ui/sharp";
import { marketMap } from "./market-map";
import type { WorldSet } from "./set";

// Asked for with the market, so that the worker has the badge of a child who earns it without
// internet. A test has no pictures.
if ("Image" in globalThis) {
  preloadSharp(PASAR_BADGE);
}

export const goods = {
  banana: { name: m.item_banana },
  fish: { name: m.item_fish },
  coconut: { name: m.item_coconut },
  corn: { name: m.item_corn },
  carrot: { name: m.item_carrot },
  tomato: { name: m.item_tomato },
  chili: { name: m.item_chili },
};

export const market: WorldSet = {
  goods,
  drawings: async () => (await import("./market-drawings")).drawnMarket,
  color: "tarp",
  map: marketMap,
  scenes: { map: () => import("../story/market") },
  rope: "palm-trunk-shade",
  closedSign: marketClosedSign,
  tips: { two: m.nenek_two_market, closed: m.closed_tip_market },
  badge: {
    art: marketBadge,
    title: m.badge_title_market,
    people: ["koki", "adik"],
    village: PASAR_BADGE,
  },
  music: "market",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 116 : 104),
  change,
};
