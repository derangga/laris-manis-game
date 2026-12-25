// World 3 as a road from the bakery to the minimarket, as BakeryMapScreen of the mockup.
import { bakeryBadge } from "@laris/art/bakery-badge";
import {
  bakeryMapAhead,
  bakeryMapBack,
  bakeryMapFront,
  bakeryMapWalked,
  minimarketGate,
} from "@laris/art/bakery-map";
import { WORLD_3 } from "@laris/game/progress";
import { SoonGate } from "../map/SoonGate";
import { m } from "../paraglide/messages.js";
import type { WorldMap } from "./set";

export const bakeryMap: WorldMap = {
  world: WORLD_3,
  title: m.map_world_bakery,
  back: () => m.back_to_world({ world: 2 }),
  stageName: (stage) => m.stage_bakery({ stage }),
  about: {
    "3-1": m.card_about_3_1,
    "3-2": m.card_about_3_2,
    "3-3": m.card_about_3_3,
    "3-4": m.card_about_3_4,
  },
  spots: [
    [232, 306],
    [356, 214],
    [486, 304],
    [612, 212],
  ],
  road: {
    back: bakeryMapBack,
    walked: bakeryMapWalked,
    ahead: bakeryMapAhead,
    gate: minimarketGate,
    front: bakeryMapFront,
  },
  badge: { art: bakeryBadge, label: m.badge_label_bakery, spot: [126, 82] },
  gate: {
    x: 704,
    y: 60,
    name: m.gate_minimarket,
    soon: { Sign: SoonGate, line: m.gate_minimarket_soon },
    inside: true,
    box: [160, 168],
  },
};
