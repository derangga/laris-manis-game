// World 5, only in 3D. Loaded only with import(), so nothing here is in the first download.
import { hypermarketBadge } from "@laris/art/hypermarket-badge";
import { hypermarketClosedSign } from "@laris/art/hypermarket-sign";
import { notesOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import { HYPERMARKET_BADGE } from "../badge/hypermarket";
import { m } from "../paraglide/messages.js";
import "../sound/hypermarket";
import { setTempo } from "../sound/sound";
import { preloadSharp } from "../ui/sharp";
import { breadChangeHelp } from "./bread/help";
import { change } from "./change/change";
import { PICTURES } from "./deal/art";
import { deal } from "./deal/deal";
import { dealGoods } from "./deal/goods";
import { hypermarketMap } from "./hypermarket-map";
import type { WorldSet } from "./set";

// As for the minimarket. A test has no pictures.
if ("Image" in globalThis) {
  for (const src of PICTURES) {
    new Image().src = src;
  }
  preloadSharp(HYPERMARKET_BADGE);
}

export const hypermarketChange = {
  ...change,
  sign: (stage: Parameters<typeof change.sign>[0]) => m.stage_hypermarket({ stage }),
  help: breadChangeHelp,
  // 150 and 200 are two notes, taken with one tap.
  takeLabel: (customer: Parameters<typeof change.takeLabel>[0]) => {
    const value = money(Number(customer.payment));
    return notesOf(value).length > 1 ? m.take_notes({ value }) : change.takeLabel(customer);
  },
};

export const hypermarket: WorldSet = {
  goods: dealGoods,
  color: "orange",
  map: hypermarketMap,
  scenes: {
    map: () => import("../story/hypermarket"),
    "5-1": () => import("../story/grandopening"),
  },
  rope: "tray-shade",
  closedSign: hypermarketClosedSign,
  tips: { two: m.nenek_two_hypermarket, closed: m.closed_tip_hypermarket },
  badge: {
    art: hypermarketBadge,
    title: m.badge_title_hypermarket,
    people: ["kupon", "kuat"],
    village: HYPERMARKET_BADGE,
  },
  music: "hypermarket",
  // Faster while three or more wait (docs/sound-design.md).
  pace: (count) => setTempo(count >= 3 ? 120 : 108),
  change: hypermarketChange,
  order: deal,
};
