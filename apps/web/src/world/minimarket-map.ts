// World 4 as a road from the minimarket to the hypermarket, as MinimarketMapScreen of the mockup.
import { minimarketBadge } from "@laris/art/minimarket-badge";
import { WORLD_4 } from "@laris/game/progress";
import way from "../map/minimarket-road.json";
import large from "../map/minimarket-large.webp";
import picture from "../map/minimarket.webp";
import { STRIDES } from "../map/strides";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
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
  // Made by design/3d/warung-look-3/scripts/minimarketmap.py. The colors of the sky and the pavement.
  village: {
    picture,
    large,
    way,
    strip: STRIDES,
    life: () => import("../map/life/minimarket"),
    blank: "linear-gradient(#8fd4ea 25%, #ddd3cb 45%)",
  },
  flatRoad: () => import("./minimarket-flat-road"),
  // On the roof of the minimarket.
  badge: {
    art: minimarketBadge,
    label: m.badge_label_minimarket,
    spot: asked2d ? [65, 94] : [212, 54],
  },
  gate: {
    x: 718,
    y: 38,
    name: m.gate_hypermarket,
    inside: true,
    box: [186, 194],
  },
};
