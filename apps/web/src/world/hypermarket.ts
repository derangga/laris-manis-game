// World 5, only in 3D. Loaded only with import(), so nothing here is in the first download.
import { hypermarketBadge } from "@laris/art/hypermarket-badge";
import { hypermarketClosedSign } from "@laris/art/hypermarket-sign";
import "@laris/game/deals";
import { m } from "../paraglide/messages.js";
// The minimarket's sounds and music, until the hypermarket has its own track.
import "../sound/minimarket";
import { setTempo } from "../sound/sound";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import { PICTURES } from "./deal/art";
import { deal } from "./deal/deal";
import { dealGoods } from "./deal/goods";
import type { WorldSet } from "./set";

// As for the minimarket. A test has no pictures.
if ("Image" in globalThis) {
  for (const src of PICTURES) {
    new Image().src = src;
  }
}

export const hypermarketChange = {
  ...change,
  sign: (stage: Parameters<typeof change.sign>[0]) => m.stage_hypermarket({ stage }),
  help: breadChangeHelp,
};

export const hypermarket: WorldSet = {
  goods: dealGoods,
  color: "orange",
  rope: "tray-shade",
  closedSign: hypermarketClosedSign,
  tips: { two: m.nenek_two_hypermarket, closed: m.closed_tip_hypermarket },
  badge: {
    art: hypermarketBadge,
    title: m.badge_title_hypermarket,
    people: ["kupon", "kuat"],
  },
  music: "minimarket",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 116 : 104),
  change: hypermarketChange,
  order: deal,
};
