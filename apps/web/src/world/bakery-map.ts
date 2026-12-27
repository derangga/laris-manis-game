// World 3 as a road from the bakery to the minimarket, as BakeryMapScreen of the mockup.
import { bakeryBadge } from "@laris/art/bakery-badge";
import { WORLD_3 } from "@laris/game/progress";
import way from "../map/bakery-road.json";
import large from "../map/bakery-large.webp";
import picture from "../map/bakery.webp";
import { STRIDES } from "../map/strides";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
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
  // Made by design/3d/warung-look-3/scripts/bakerymap.py. The colors of the sky and the grass.
  village: {
    picture,
    large,
    way,
    strip: STRIDES,
    life: () => import("../map/life/bakery"),
    blank: "linear-gradient(#8fd4ea 25%, #8fc850 45%)",
  },
  flatRoad: () => import("./bakery-flat-road"),
  // On the roof of the bakery.
  badge: {
    art: bakeryBadge,
    label: m.badge_label_bakery,
    spot: asked2d ? [126, 82] : [218, 54],
  },
  gate: {
    x: 704,
    y: 60,
    name: m.gate_minimarket,
    inside: true,
    box: [160, 168],
  },
};
