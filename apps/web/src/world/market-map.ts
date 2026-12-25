// World 2 as a road from the stall to the bakery, as MarketMapScreen of the mockup.
import { marketBadge } from "@laris/art/market-badge";
import {
  bakeryGate,
  marketMapAhead,
  marketMapBack,
  marketMapFront,
  marketMapWalked,
} from "@laris/art/market-map";
import { WORLD_2 } from "@laris/game/progress";
import { SoonGate } from "../map/SoonGate";
import { m } from "../paraglide/messages.js";
import type { WorldMap } from "./set";

export const marketMap: WorldMap = {
  world: WORLD_2,
  title: m.map_world_market,
  back: () => m.back_to_world({ world: 1 }),
  stageName: (stage) => m.stage_market({ stage }),
  about: {
    "2-1": m.card_about_2_1,
    "2-2": m.card_about_2_2,
    "2-3": m.card_about_2_3,
    "2-4": m.card_about_2_4,
  },
  spots: [
    [240, 224],
    [356, 308],
    [484, 214],
    [612, 300],
  ],
  // At 2-1 the child would hide Nenek.
  firstDrop: 38,
  road: {
    back: marketMapBack,
    walked: marketMapWalked,
    ahead: marketMapAhead,
    gate: bakeryGate,
    front: marketMapFront,
  },
  badge: { art: marketBadge, label: m.badge_label_market },
  gate: { x: 704, y: 60, name: m.gate_bakery, soon: SoonGate, inside: true },
};
