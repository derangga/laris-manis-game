import { bakeryBadge } from "@laris/art/bakery-badge";
import * as evening from "@laris/art/bakery-closed";
import { bakeryJarFront } from "@laris/art/bakery-jar";
import {
  bakeryMapAhead,
  bakeryMapBack,
  bakeryMapFront,
  bakeryMapWalked,
  minimarketGate,
} from "@laris/art/bakery-map";
import {
  bakeryAwning,
  bakeryPostLeft,
  bakeryPostRight,
  bakeryWindow,
} from "@laris/art/bakery-scene";
import { bagMissing, bagServed, duskShade, lampGlow } from "@laris/art/closed";
import { avatar } from "@laris/art/cousins";
import { jarBack, jarCoins, jarPool } from "@laris/art/jar";
import { nenek } from "@laris/art/nenek";
import { awningShade, counter } from "@laris/art/scene";
import { iconBack, iconSettings } from "@laris/art/screen-icons";
import { BOX, stageLayers } from "../../map/art";
import { childLayer } from "../../map/flat-child";
import { present } from "../../present";
import { at, fill } from "../../ui/layers";
import type { Layer } from "../../ui/layers";
import { oyenLayers } from "../../ui/Oyen";
import { alone } from "./alone";
import type { ArtGroup, ArtView } from "./art-views";

const SPOTS = [
  [232, 306],
  [356, 214],
  [486, 304],
  [612, 212],
] as const;

const SPOTS_SHOWN = [
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 2, gold: false },
  { state: "next", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
] as const;

const jar = (coins: number) => [jarPool, jarBack, ...jarCoins.slice(0, coins), bakeryJarFront];

// BakeryMapScreen without its words.
function mapScreen(width: number, height: number): ArtView {
  const scale = Math.max(width / 844, height / 390);
  const px = (x: number) => Math.round((width - 844 * scale) / 2 + x * scale);
  const py = (y: number) => Math.round((height - 390 * scale) / 2 + y * scale);
  const corner = (i: number) => {
    const [x, y] = present(SPOTS[i], "a map spot");
    return [px(x) + BOX.left, py(y) + BOX.top] as const;
  };
  return {
    label: `bakery map ${width} x ${height}`,
    width,
    height,
    layers: [
      fill(
        [
          bakeryMapBack,
          ...bakeryMapWalked.slice(0, 3),
          ...bakeryMapAhead.slice(3),
          minimarketGate,
          bakeryMapFront,
        ],
        [0, 0, width, height],
        "xMidYMid slice",
      ),
      at([bakeryBadge], px(126) - 29, py(82), 58 / 200),
      ...SPOTS_SHOWN.flatMap((spot, i) => stageLayers(spot, ...corner(i))),
      childLayer("bimo", ...corner(2)),
      at([iconBack], 19, 17, 26 / 24),
      at(avatar("bimo"), width - 104 - 22 * (48 / 144), 6 + 8 * (48 / 144), 48 / 144),
      at([iconSettings], width - 41, 17, 26 / 24),
    ],
  };
}

// BakeryScene in the evening. `sill` is the counter's top above the bottom, less 6, as in ui/shop.ts.
function bakeryShop(width: number, height: number, sill: number): Array<Layer> {
  const sky = height - sill;
  const lampX = Math.round(width * 0.67);
  return [
    ...[evening.bakeryDuskRoom, evening.bakeryDuskSky, evening.bakeryDuskTown, bakeryWindow].map(
      (drawing) => fill([drawing], [0, 0, width, sky], "xMidYMax slice"),
    ),
    at([evening.bakeryBlind(Math.round((sky - 6) * 0.3))], 0, 30),
    fill([bakeryPostLeft], [0, 0, 30, sky], "none"),
    fill([bakeryPostRight], [width - 26, 0, 26, sky], "none"),
    fill([awningShade], [0, 30, width, 30], "none"),
    at([bakeryAwning], 0, 0),
    fill([counter], [0, sky - 6, width, 150], "none"),
    fill([duskShade], [0, sky, width, sill], "none"),
    at([lampGlow], lampX, 26),
    at([evening.bakeryLamp], lampX, 26),
  ];
}

// ClosedScreen without its board and words, at a stage that needs 2 customers.
function closedScreen(width: number, height: number): ArtView {
  const wide = width > 740;
  const nenekWidth = wide ? 150 : 116;
  const nenekX = wide ? 662 : 512;
  const behind = (wide ? 96 : 92) - 6;
  const bag = wide ? 56 : 48;
  const bags = [bagServed, bagMissing];
  const board = wide ? 44 + 420 / 2 : 20 + 344 / 2;
  const firstBag = board - (bags.length * (bag + 14) - 14) / 2;
  return {
    label: `bakery closed ${width} x ${height}`,
    width,
    height,
    layers: [
      ...bakeryShop(width, height, behind),
      at([evening.bakeryClosedSign], nenekX + (wide ? 30 : 12), 26),
      at([nenek], nenekX, height - behind - nenekWidth * 1.3, nenekWidth / 100),
      at(jar(5), wide ? 536 : 392, height - (wide ? 118 : 104), wide ? 1 : 76 / 84),
      ...oyenLayers(width - (wide ? 130 : 100), height - 14 - (wide ? 104 : 92), wide ? 104 : 92),
      ...bags.map((drawing, i) =>
        at([drawing], firstBag + i * (bag + 14), (wide ? 130 : 122) - (54 * bag) / 60, bag / 60),
      ),
    ],
  };
}

export const bakeryScreens: ReadonlyArray<ArtGroup> = [
  { title: "Bakery map", background: "sky", views: [mapScreen(844, 390), mapScreen(640, 360)] },
  {
    title: "Bakery closed shop",
    background: "wall",
    views: [closedScreen(844, 390), closedScreen(640, 360)],
  },
  {
    title: "Bakery jar and badge",
    background: "cream",
    views: [
      ...[0, 5, 12].map((coins) => alone(`bakery jar ${coins}`, jar(coins), 84)),
      alone("bakery badge 164", [bakeryBadge], 164),
      alone("bakery badge 58", [bakeryBadge], 58),
    ],
  },
];
