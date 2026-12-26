// The art of the map, placed as MapScreen and MapStage of the mockup. The dev art page uses it too.
import { badge } from "@laris/art/badge";
import { bimo, tala } from "@laris/art/cousins";
import type { Drawing } from "@laris/art/format";
import { tapHand } from "@laris/art/icons";
import { stageLocked, stageNext, stagePlayed } from "@laris/art/stages";
import { star, starEmpty, starGold } from "@laris/art/stars";
import { WORLD_1 } from "@laris/game/progress";
import { m } from "../paraglide/messages.js";
import { asked2d } from "../shift/view";
import { at } from "../ui/layers";
import type { Layer } from "../ui/layers";
import type { Road, WorldMap } from "../world/set";
import bimoWalk from "./bimo-walk.webp";
import type { Strip } from "./road";
import way from "./road.json";
import { SPOTS } from "./spots";
import type { MapSpot, StageState } from "./stages";
import talaWalk from "./tala-walk.webp";
import picture from "./warung.webp";

// Where a stage's 84 x 96 box starts, from its circle.
export const BOX = { left: -42, top: -52 };

const STAGE_ART = { played: stagePlayed, next: stageNext, locked: stageLocked } satisfies Record<
  StageState,
  Drawing
>;

// Blue dots up to the current stage and cream dots after it.
export const scenery = (current: number, road: Road) => [
  road.back,
  ...road.walked.slice(0, current + 1),
  ...road.ahead.slice(current + 1),
  road.gate,
  road.front,
];

// One stage without its number. `left` and `top` are of its box.
export function stageLayers(
  { state, stars, gold }: Omit<MapSpot, "stage">,
  left = 0,
  top = 0,
): Array<Layer> {
  return [
    at([STAGE_ART[state]], left, top),
    ...(state === "locked" ? [] : [0, 1, 2]).map((i) =>
      at(
        [(i < stars ? star : starEmpty)(26.5)],
        left + 1 + i * 27.5,
        top + 60 + (i === 1 ? 5 : 0),
        0.265,
      ),
    ),
    ...(gold ? [at([starGold], left + 53, top - 8, 0.38)] : []),
  ];
}

// The badge on the shop's roof, with `x` and `y` of the drawing's (142, 96).
export const badgeLayer = (x: number, y: number, art: Drawing = badge) =>
  at([art], x - 29, y, 58 / 200);

// The child, to the left of the stage whose box starts at (left, top).
export const childLayer = (player: "bimo" | "tala", left: number, top: number) =>
  at([(player === "tala" ? tala : bimo).map], left - 50, top - 20 + (24 * 50) / 160, 50 / 160);

// Right of the next stage, pointing at it.
export const handLayer = (left: number, top: number): Layer => ({
  ...at([tapHand], left + 72, top + 30),
  class: "lm-point",
});

// World 1's walk: 10 pictures a round. For the smooth one of strides.ts, its map names that.
const WALK: Strip = { src: { bimo: bimoWalk, tala: talaWalk }, columns: 10, pictures: 10 };

// World 1's map is in the first download. Another world's comes with its set.
export const WARUNG_MAP: WorldMap = {
  world: WORLD_1,
  title: m.map_world,
  stageName: (stage) => m.stage_warung({ stage }),
  about: {
    "1-1": m.card_about_1_1,
    "1-2": m.card_about_1_2,
    "1-3": m.card_about_1_3,
    "1-4": m.card_about_1_4,
  },
  spots: SPOTS,
  // Made by design/3d/warung-look-3/scripts/map.py.
  village: { picture, way, strip: WALK },
  flatRoad: () => import("./flat-road"),
  // Left of the lamp, on the roof beside the name.
  badge: { art: badge, label: m.badge_label, ...(!asked2d && { spot: [184, 58] }) },
  gate: { x: 692, y: 70, name: m.gate_market },
};
