import { bagMissing, bagServed, duskShade, lampGlow } from "@laris/art/closed";
import { avatar } from "@laris/art/cousins";
import { jarBack, jarCoins, jarPool } from "@laris/art/jar";
import { minimarketBadge } from "@laris/art/minimarket-badge";
import * as evening from "@laris/art/minimarket-closed";
import { minimarketJarFront } from "@laris/art/minimarket-jar";
import {
  hypermarketGate,
  minimarketMapAhead,
  minimarketMapBack,
  minimarketMapFront,
  minimarketMapWalked,
} from "@laris/art/minimarket-map";
import {
  minimarketAwning,
  minimarketDoor,
  minimarketPostLeft,
  minimarketPostRight,
} from "@laris/art/minimarket-scene";
import { nenek } from "@laris/art/nenek";
import { awningShade, counter } from "@laris/art/scene";
import { iconBack, iconSettings } from "@laris/art/screen-icons";
import { badgeLayer, BOX, stageLayers } from "../../map/art";
import { childLayer } from "../../map/flat-child";
import { present } from "../../present";
import { at, fill } from "../../ui/layers";
import type { Layer } from "../../ui/layers";
import { oyenLayers } from "../../ui/Oyen";
import { alone } from "./alone";
import type { ArtGroup, ArtView } from "./art-views";

const SPOTS = [
  [214, 314],
  [344, 226],
  [474, 316],
  [600, 226],
] as const;

const SPOTS_SHOWN = [
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 2, gold: false },
  { state: "next", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
] as const;

const ALL_PASSED = [
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 3, gold: false },
  { state: "played", stars: 3, gold: false },
] as const;

const jar = (coins: number) => [jarPool, jarBack, ...jarCoins.slice(0, coins), minimarketJarFront];

// MinimarketMapScreen without its words. The gate's sign starts at (625, 60) on 844 x 390.
function mapScreen(width: number, height: number, done: boolean): ArtView {
  const spots = done ? ALL_PASSED : SPOTS_SHOWN;
  const walked = done ? 4 : 3;
  const scale = Math.max(width / 844, height / 390);
  const px = (x: number) => Math.round((width - 844 * scale) / 2 + x * scale);
  const py = (y: number) => Math.round((height - 390 * scale) / 2 + y * scale);
  const corner = (i: number) => {
    const [x, y] = present(SPOTS[i], "a map spot");
    return [px(x) + BOX.left, py(y) + BOX.top] as const;
  };
  return {
    label: `minimarket map ${width} x ${height}`,
    width,
    height,
    layers: [
      fill(
        [
          minimarketMapBack,
          ...minimarketMapWalked.slice(0, walked),
          ...minimarketMapAhead.slice(walked),
          hypermarketGate,
          minimarketMapFront,
        ],
        [0, 0, width, height],
        "xMidYMid slice",
      ),
      ...(done ? [badgeLayer(Math.max(6, px(118) - 82) + 29, py(94), minimarketBadge)] : []),
      ...spots.flatMap((spot, i) => stageLayers(spot, ...corner(i))),
      childLayer("bimo", ...corner(walked - 1)),
      at([iconBack], 19, 17, 26 / 24),
      at(avatar("bimo"), width - 104 - 22 * (48 / 144), 6 + 8 * (48 / 144), 48 / 144),
      at([iconSettings], width - 41, 17, 26 / 24),
    ],
  };
}

// MinimarketScene at closing time. `sill` is the counter's top above the bottom, less 6.
function minimarketShop(width: number, height: number, sill: number): Array<Layer> {
  const above = height - sill;
  const lampX = Math.round(width * 0.67);
  return [
    ...[
      evening.minimarketDuskRoom,
      evening.minimarketDuskSky,
      evening.minimarketDuskTown,
      minimarketDoor,
    ].map((drawing) => fill([drawing], [0, 0, width, above], "xMidYMax slice")),
    at([evening.minimarketShutter(Math.round((above - 6) * 0.3))], 0, 30),
    fill([minimarketPostLeft], [0, 0, 30, above], "none"),
    fill([minimarketPostRight], [width - 26, 0, 26, above], "none"),
    fill([awningShade], [0, 30, width, 30], "none"),
    at([minimarketAwning], 0, 0),
    fill([counter], [0, above - 6, width, 150], "none"),
    fill([duskShade], [0, above, width, sill], "none"),
    at([lampGlow], lampX, 26),
    at([evening.minimarketLamp], lampX, 26),
  ];
}

// ClosedScreen without its board and words, at stage 4-3, which needs 2 customers.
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
    label: `minimarket closed ${width} x ${height}`,
    width,
    height,
    layers: [
      ...minimarketShop(width, height, behind),
      at([evening.minimarketClosedSign], nenekX + (wide ? 30 : 12), 26),
      at([nenek], nenekX, height - behind - nenekWidth * 1.3, nenekWidth / 100),
      at(jar(5), wide ? 536 : 392, height - (wide ? 118 : 104), wide ? 1 : 76 / 84),
      ...oyenLayers(width - (wide ? 130 : 100), height - 14 - (wide ? 104 : 92), wide ? 104 : 92),
      ...bags.map((drawing, i) =>
        at([drawing], firstBag + i * (bag + 14), (wide ? 130 : 122) - (54 * bag) / 60, bag / 60),
      ),
    ],
  };
}

export const minimarketScreens: ReadonlyArray<ArtGroup> = [
  {
    title: "Minimarket map",
    background: "sky",
    views: [mapScreen(844, 390, false), mapScreen(640, 360, true)],
  },
  {
    title: "Minimarket closed shop",
    background: "wall",
    views: [closedScreen(844, 390), closedScreen(640, 360)],
  },
  {
    title: "Minimarket jar and badge",
    background: "cream",
    views: [
      ...[0, 5, 12].map((coins) => alone(`minimarket jar ${coins}`, jar(coins), 84)),
      alone("minimarket badge 164", [minimarketBadge], 164),
      alone("minimarket badge 58", [minimarketBadge], 58),
    ],
  },
];
