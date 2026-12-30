// World 6 as a road from the bus station through four cities, as BranchMapScreen of the mockup.
import { branchBadge } from "@laris/art/branch-badge";
import { WORLD_6 } from "@laris/game/progress";
import way from "../map/branch-road.json";
import large from "../map/branch-large.webp";
import picture from "../map/branch.webp";
import { STRIDES } from "../map/strides";
import { m } from "../paraglide/messages.js";
import { City } from "./branch/City";
import type { WorldMap } from "./set";

export const branchMap: WorldMap = {
  world: WORLD_6,
  title: m.map_world_branch,
  back: () => m.back_to_world({ world: 5 }),
  stageName: (stage) => {
    if (stage === "6-1") {
      return m.stage_bandung({ stage });
    }
    if (stage === "6-2") {
      return m.stage_yogya({ stage });
    }
    return stage === "6-3" ? m.stage_bali({ stage }) : m.stage_jakarta({ stage });
  },
  about: {
    "6-1": m.card_about_6_1,
    "6-2": m.card_about_6_2,
    "6-3": m.card_about_6_3,
    "6-4": m.card_about_6_4,
  },
  cities: {
    "6-1": m.city_bandung,
    "6-2": m.city_yogya,
    "6-3": m.city_bali,
    "6-4": m.city_jakarta,
  },
  City,
  spots: [
    [214, 314],
    [344, 226],
    [474, 316],
    [600, 226],
  ],
  // Or the child covers the name of the city.
  firstLeft: 86,
  // Made by design/3d/warung-look-3/scripts/branchmap.py. The colors of the sky and the grass.
  village: {
    picture,
    large,
    way,
    strip: STRIDES,
    life: () => import("../map/life/branch"),
    // What volcano() of that script prints.
    smoke: [414, 38],
    blank: "linear-gradient(#8fd4ea 25%, #8fc850 45%)",
  },
  // Beside the bus.
  badge: { art: branchBadge, label: m.badge_label_branch, spot: [88, 122] },
  // The way home, which needs no stars.
  gate: {
    x: 718,
    y: 60,
    name: m.gate_home,
    open: m.gate_home_open,
    inside: true,
    box: [170, 178],
  },
};
