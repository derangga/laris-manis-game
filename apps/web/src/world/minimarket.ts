// World 4. Loaded only with import(), so nothing here is in the first download. What only the flat
// look draws is in minimarket-drawings.ts.
import { minimarketBadge } from "@laris/art/minimarket-badge";
import { minimarketClosedSign } from "@laris/art/minimarket-sign";
import "@laris/game/basket";
import { MINIMARKET_BADGE } from "../badge/minimarket";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
// Also the drawer, the coins and the voices of the people from the earlier worlds.
import "../sound/minimarket";
import { setTempo } from "../sound/sound";
import { preloadSharp } from "../ui/sharp";
import { basket } from "./basket/basket";
import { basketGoods } from "./basket/goods";
import { PICTURES } from "./basket/solid-art";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import { minimarketMap } from "./minimarket-map";
import type { WorldSet } from "./set";

// Asked for with the minimarket, so that the worker has them for a child who plays it again without
// internet, and the badge for one who earns it there. A test has no pictures.
if ("Image" in globalThis && !asked2d) {
  for (const src of PICTURES) {
    new Image().src = src;
  }
  preloadSharp(MINIMARKET_BADGE);
}

export const minimarketChange = {
  ...change,
  sign: (stage: Parameters<typeof change.sign>[0]) => m.stage_minimarket({ stage }),
  help: breadChangeHelp,
};

export const minimarket: WorldSet = {
  goods: basketGoods,
  drawings: async () => (await import("./minimarket-drawings")).drawnMinimarket,
  color: "purple",
  map: minimarketMap,
  scenes: { map: () => import("../story/minimarket") },
  rope: "tray-shade",
  closedSign: minimarketClosedSign,
  tips: { two: m.nenek_two_minimarket, closed: m.closed_tip_minimarket },
  badge: {
    art: minimarketBadge,
    title: m.badge_title_minimarket,
    people: ["satpam", "dino"],
    village: MINIMARKET_BADGE,
  },
  music: "minimarket",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 116 : 104),
  change: minimarketChange,
  order: basket,
};
