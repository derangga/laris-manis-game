// World 2 as a road from the stall to the bakery, as MarketMapScreen of the mockup.
import { marketBadge } from "@laris/art/market-badge";
import { WORLD_2 } from "@laris/game/progress";
import way from "../map/pasar-road.json";
import large from "../map/pasar-large.webp";
import picture from "../map/pasar.webp";
import { STRIDES } from "../map/strides";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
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
  // In the drawing of 2D, the child at 2-1 would hide Nenek.
  firstDrop: 38,
  // Made by design/3d/warung-look-3/scripts/marketmap.py. The colors of the sky and the paving.
  village: {
    picture,
    large,
    way,
    strip: STRIDES,
    life: () => import("../map/life/pasar"),
    blank: "linear-gradient(#8fd4ea 25%, #e9c998 45%)",
  },
  flatRoad: () => import("./market-flat-road"),
  // On the roof of Nenek's stall.
  badge: {
    art: marketBadge,
    label: m.badge_label_market,
    ...(!asked2d && { spot: [124, 56] }),
  },
  gate: { x: 704, y: 60, name: m.gate_bakery, inside: true },
};
