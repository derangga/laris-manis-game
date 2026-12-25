// World 4 as a road from the minimarket to the hypermarket, as MinimarketMapScreen of the mockup.
import { minimarketBadge } from "@laris/art/minimarket-badge";
import {
  hypermarketGate,
  minimarketMapAhead,
  minimarketMapBack,
  minimarketMapFront,
  minimarketMapWalked,
} from "@laris/art/minimarket-map";
import { WORLD_4 } from "@laris/game/progress";
import { SoonGate } from "../map/SoonGate";
import { m } from "../paraglide/messages.js";
import type { WorldMap } from "./set";

export const minimarketMap: WorldMap = {
  world: WORLD_4,
  title: m.map_world_minimarket,
  back: () => m.back_to_world({ world: 3 }),
  stageName: (stage) => m.stage_minimarket({ stage }),
  about: {
    "4-1": m.card_about_4_1,
    "4-2": m.card_about_4_2,
    "4-3": m.card_about_4_3,
    "4-4": m.card_about_4_4,
  },
  spots: [
    [214, 314],
    [344, 226],
    [474, 316],
    [600, 226],
  ],
  road: {
    back: minimarketMapBack,
    walked: minimarketMapWalked,
    ahead: minimarketMapAhead,
    gate: hypermarketGate,
    front: minimarketMapFront,
  },
  badge: { art: minimarketBadge, label: m.badge_label_minimarket, spot: [65, 94] },
  gate: {
    x: 718,
    y: 38,
    name: m.gate_hypermarket,
    soon: { Sign: SoonGate, line: m.gate_hypermarket_soon },
    inside: true,
    box: [186, 194],
  },
};
