// The art of the market's map, evening, jar and badge, placed as the mockup places it.
import { duskShade, duskSky, lamp, lampGlow, bagMissing, bagServed } from "@laris/art/closed";
import type { Drawing } from "@laris/art/format";
import { jarBack, jarCoins, jarPool } from "@laris/art/jar";
import { marketBadge } from "@laris/art/market-badge";
import * as closing from "@laris/art/market-closed";
import { marketJarFront } from "@laris/art/market-jar";
import * as map from "@laris/art/market-map";
import * as market from "@laris/art/market-scene";
import { marketClosedSign } from "@laris/art/market-sign";
import { nenek } from "@laris/art/nenek";
import { BOX, handLayer, stageLayers } from "../../map/art";
import { childLayer } from "../../map/flat-child";
import type { MapSpot } from "../../map/stages";
import { present } from "../../present";
import { at, fill } from "../../ui/layers";
import { oyenLayers } from "../../ui/Oyen";
import { marketMap as marketMapData } from "../../world/market-map";
import type { ArtGroup, ArtView } from "./art-views";

type Spots = ReadonlyArray<Omit<MapSpot, "stage">>;

// MarketMapScreen without its words and buttons. `current` is where the child stands.
function marketMap(width: number, height: number, current: number, spots: Spots): ArtView {
  const scale = Math.max(width / 844, height / 390);
  const px = (x: number) => Math.round((width - 844 * scale) / 2 + x * scale);
  const py = (y: number) => Math.round((height - 390 * scale) / 2 + y * scale);
  const corner = (i: number) => {
    const [x, y] = present(marketMapData.spots[i], "a map spot");
    return [px(x) + BOX.left, py(y) + BOX.top] as const;
  };
  const [left, top] = corner(current);
  const full = spots.every(({ stars }) => stars === 3);
  return {
    label: `market map ${width} x ${height}, at 2-${current + 1}`,
    width,
    height,
    layers: [
      fill(
        [
          map.marketMapBack,
          ...map.marketMapWalked.slice(0, current + 1),
          ...map.marketMapAhead.slice(current + 1),
          map.bakeryGate,
          map.marketMapFront,
        ],
        [0, 0, width, height],
        "xMidYMid slice",
      ),
      ...(full ? [at([marketBadge], px(142) - 29, py(96), 58 / 200)] : []),
      ...spots.flatMap((spot, i) => stageLayers(spot, ...corner(i))),
      // At 2-1 the child stands lower, so Nenek stays in sight.
      childLayer("bimo", left, current ? top : top + 38),
      ...(spots[current]?.state === "next" ? [handLayer(left, top)] : []),
    ],
  };
}

const START: Spots = [
  { state: "next", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
];
const HALF: Spots = [
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 2, gold: false },
  { state: "next", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
];
const DONE: Spots = HALF.map(() => ({ state: "played", stars: 3, gold: false }));

const ropes = (x: number): Drawing => ({
  box: [x, 20, 5, 50],
  pivot: [x, 20],
  paths: [{ d: `M${x} 20h5v50h-5Z`, fill: "palm-trunk-shade" }],
});

// ClosedScreen without its board, words and buttons.
function marketClosed(width: number, height: number): ArtView {
  const wide = width > 740;
  const counterTop = wide ? 96 : 92;
  const sill = counterTop - 6;
  const sky = height - sill;
  const lampX = Math.round(width * 0.67);
  const shutter = Math.round((height - counterTop) * 0.3);
  const nenekWidth = wide ? 150 : 116;
  const nenekX = wide ? 662 : 512;
  const board = wide ? { left: 44, width: 420 } : { left: 20, width: 344 };
  const bag = wide ? 56 : 48;
  return {
    label: `market closed ${width} x ${height}`,
    width,
    height,
    layers: [
      fill([duskSky, closing.marketDuskStreet], [0, 0, width, sky], "xMidYMax slice"),
      at([closing.marketCurtain], 0, 30 + shutter - 204),
      fill([market.marketPostLeft], [0, 0, 30, sky], "none"),
      fill([market.marketPostRight], [width - 22, 0, 22, sky], "none"),
      fill([market.awningShade], [0, 30, width, 30], "none"),
      at([market.marketAwning], 0, 0),
      fill([market.counter], [0, height - sill - 6, width, 150], "none"),
      fill([duskShade], [0, height - sill, width, sill], "none"),
      at([lampGlow], lampX, 26),
      at([lamp], lampX, 26),
      at([marketClosedSign], nenekX + (wide ? 30 : 12), 26),
      at([ropes(board.left + 34)], 0, 0),
      at([ropes(board.left + board.width - 39)], 0, 0),
      at([nenek], nenekX, height - sill - nenekWidth * 1.3, nenekWidth / 100),
      at(jar(5), wide ? 536 : 392, height - (wide ? 118 : 104), wide ? 1 : 76 / 84),
      ...oyenLayers(width - (wide ? 130 : 100), height - 14 - (wide ? 104 : 92), wide ? 104 : 92),
      ...[bagServed, bagServed, bagMissing].map((drawing, i) =>
        at(
          [drawing],
          (wide ? 160 : 110) + i * (bag + 14),
          (wide ? 130 : 122) - (54 * bag) / 60,
          bag / 60,
        ),
      ),
    ],
  };
}

function jar(coins: number): Array<Drawing> {
  return [jarPool, jarBack, ...jarCoins.slice(0, coins), marketJarFront];
}

// One part on its own, `width` pixels wide.
function alone(label: string, drawings: ReadonlyArray<Drawing>, width: number): ArtView {
  const { width: units, height } = at(drawings, 0, 0);
  const layer = at(drawings, 0, 0, width / units);
  return {
    label,
    width,
    height: (height * width) / units,
    layers: [{ ...layer, left: 0, top: 0 }],
    whole: true,
  };
}

export const marketScreens: ReadonlyArray<ArtGroup> = [
  {
    title: "World 2: map",
    background: "sky",
    views: [
      marketMap(844, 390, 2, HALF),
      marketMap(640, 360, 2, HALF),
      marketMap(844, 390, 0, START),
      marketMap(640, 360, 3, DONE),
    ],
  },
  {
    title: "World 2: closed market",
    background: "wall",
    views: [marketClosed(844, 390), marketClosed(640, 360)],
  },
  {
    title: "World 2: jar and badge",
    background: "cream",
    views: [
      ...[0, 5, 6, 12].map((coins) => alone(`market jar ${coins}`, jar(coins), 84)),
      alone("market jar 6, small", jar(6), 76),
      alone("market badge 164", [marketBadge], 164),
      alone("market badge 58", [marketBadge], 58),
    ],
  },
];
