// World 3. Loaded only with import(), so nothing here is in the first download. What only the flat
// look draws is in bakery-drawings.ts.
import { bakeryBadge } from "@laris/art/bakery-badge";
import { bakeryClosedSign } from "@laris/art/bakery-sign";
import "@laris/game/bread";
import { BAKERY_BADGE } from "../badge/bakery";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
import "../sound/bakery";
// The drawer, the coins and the voices of the market's people.
import "../sound/market";
import { setTempo } from "../sound/sound";
import { preloadSharp } from "../ui/sharp";
import { bakeryMap } from "./bakery-map";
import { bread, wedding } from "./bread/bread";
import { breadGoods } from "./bread/goods";
import { breadChangeHelp } from "./bread/help";
import { PICTURES } from "./bread/solid-art";
import { change } from "./change/change";
import type { WorldSet } from "./set";

// Asked for with the bakery, so that the worker has them for a child who plays it again without
// internet, and the badge for one who earns it there. A test has no pictures.
if ("Image" in globalThis && !asked2d) {
  for (const src of Object.values(PICTURES)) {
    new Image().src = src;
  }
  preloadSharp(BAKERY_BADGE);
}

export const bakeryChange = {
  ...change,
  sign: (stage: Parameters<typeof change.sign>[0]) => m.stage_bakery({ stage }),
  help: breadChangeHelp,
};

export const bakery: WorldSet = {
  goods: breadGoods,
  drawings: async () => (await import("./bakery-drawings")).drawnBakery,
  color: "pink",
  map: bakeryMap,
  scenes: { map: () => import("../story/bakery"), "3-4": () => import("../story/wedding") },
  rope: "bake-wood-shade",
  closedSign: bakeryClosedSign,
  tips: { two: m.nenek_two_bakery, closed: m.closed_tip_bakery },
  badge: {
    art: bakeryBadge,
    title: m.badge_title_bakery,
    people: ["pos", "guru"],
    village: BAKERY_BADGE,
  },
  music: "bakery",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 108 : 96),
  change: bakeryChange,
  order: bread,
  wedding,
};
