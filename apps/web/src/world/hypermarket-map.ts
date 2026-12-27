// World 5 as a road from the hypermarket to the bus station, as HypermarketMapScreen of the mockup.
import { hypermarketBadge } from "@laris/art/hypermarket-badge";
import { WORLD_5 } from "@laris/game/progress";
import way from "../map/hypermarket-road.json";
import large from "../map/hypermarket-large.webp";
import picture from "../map/hypermarket.webp";
import { SoonGate } from "../map/SoonGate";
import { STRIDES } from "../map/strides";
import { m } from "../paraglide/messages.js";
import type { WorldMap } from "./set";

export const hypermarketMap: WorldMap = {
  world: WORLD_5,
  title: m.map_world_hypermarket,
  back: () => m.back_to_world({ world: 4 }),
  stageName: (stage) => m.stage_hypermarket({ stage }),
  about: {
    "5-1": m.card_about_5_1,
    "5-2": m.card_about_5_2,
    "5-3": m.card_about_5_3,
    "5-4": m.card_about_5_4,
  },
  spots: [
    [214, 314],
    [344, 226],
    [474, 316],
    [600, 226],
  ],
  // Made by design/3d/warung-look-3/scripts/hypermarketmap.py. The colors of the sky and the grass.
  village: {
    picture,
    large,
    way,
    strip: STRIDES,
    life: () => import("../map/life/hypermarket"),
    blank: "linear-gradient(#8fd4ea 25%, #8fc850 45%)",
  },
  // At the right end of the roof, clear of the shop's name and of the map's on a small phone.
  badge: {
    art: hypermarketBadge,
    label: m.badge_label_hypermarket,
    spot: [256, 56],
  },
  // Left of the end of the road: over it the sign hides the clock and the name of the bus station.
  gate: {
    x: 596,
    y: 38,
    name: m.gate_branches,
    soon: { Sign: SoonGate, line: m.gate_branches_soon },
    inside: true,
    box: [170, 178],
  },
};
