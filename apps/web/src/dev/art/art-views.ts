// The art that Solid screens show through <Art>, set up like the screens of the mockup.
import { badge } from "@laris/art/badge";
import { confetti, nenekCheer } from "@laris/art/cheer";
import * as evening from "@laris/art/closed";
import { bimo, tala } from "@laris/art/cousin-poses";
import { avatar } from "@laris/art/cousins";
import type { Drawing } from "@laris/art/format";
import { logo } from "@laris/art/logo";
import { nenek } from "@laris/art/nenek";
import { apron, candy, nenekGive, nenekTired } from "@laris/art/opening";
import { farQueue, road } from "@laris/art/opening-road";
import * as screenIcons from "@laris/art/screen-icons";
import { star, starEmpty, starGold } from "@laris/art/stars";
import { badgeLayer, BOX, scenery, stageLayers } from "../../map/art";
import { childLayer } from "../../map/flat-child";
import { road as mapRoad } from "../../map/flat-road";
import { SPOTS } from "../../map/spots";
import { backdrop, calculator, cousin, figures, PLAIN } from "../../opening/art";
import type { Picture } from "../../opening/art";
import { sum } from "../../opening/sum";
import type { Text } from "../../opening/sum";
import { present } from "../../present";
import { jarDrawings as jar } from "../../result/SavingsJar";
import { turnLayers } from "../../turn/art";
import { at, fill } from "../../ui/layers";
import type { Layer } from "../../ui/layers";
import { oyenLayers } from "../../ui/Oyen";
import { shop } from "../../ui/shop";
import { bakeryScreens } from "./bakery-screen-views";
import { bakeryShift } from "./bakery-shift-views";
import { branch } from "./branch-views";
import { hypermarket } from "./hypermarket-views";
import { marketScreens } from "./market-screen-views";
import { marketShift } from "./market-shift-views";
import { minimarketScreens } from "./minimarket-screen-views";
import { minimarketShift } from "./minimarket-shift-views";

export type ArtView = {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly layers: ReadonlyArray<Layer>;
  readonly texts?: ReadonlyArray<Text>;
  // A rendered picture that fills the view, for what has no drawing.
  readonly picture?: string;
  // Laid on the picture of a box of 10, with the number, as SouvenirBox of the mockup does.
  readonly souvenir?: string;
  // A screen cuts off what reaches past its edges. A part alone shows all of it.
  readonly whole?: boolean;
};

export type ArtGroup = {
  readonly title: string;
  readonly background: "sky" | "wood" | "wall" | "cream";
  readonly views: ReadonlyArray<ArtView>;
};

function alone(label: string, drawings: ReadonlyArray<Drawing>, width: number): ArtView {
  const { width: units, height } = at(drawings, 0, 0);
  const scale = width / units;
  const layer = at(drawings, 0, 0, scale);
  return {
    label,
    width,
    height: height * scale,
    layers: [{ ...layer, left: 0, top: 0, label }],
    whole: true,
  };
}

function opening(picture: Picture, width: number, height: number): ArtView {
  const wide = width > 740;
  const { layers, texts } = figures(picture, wide);
  return {
    label: `opening ${picture}, ${width} x ${height}`,
    width,
    height,
    layers: [...backdrop(picture, { width, height, wide }), ...layers],
    texts,
  };
}

const SPOTS_SHOWN = [
  { state: "played", stars: 3, gold: true },
  { state: "played", stars: 2, gold: false },
  { state: "next", stars: 0, gold: false },
  { state: "locked", stars: 0, gold: false },
] as const;

// MapScreen without its words. The mockup crops its 844 x 390 drawing to fill the screen.
function mapScreen(width: number, height: number): ArtView {
  const scale = Math.max(width / 844, height / 390);
  const px = (x: number) => Math.round((width - 844 * scale) / 2 + x * scale);
  const py = (y: number) => Math.round((height - 390 * scale) / 2 + y * scale);
  const corner = (i: number) => {
    const [x, y] = present(SPOTS[i], "a map spot");
    return [px(x) + BOX.left, py(y) + BOX.top] as const;
  };
  return {
    label: `map ${width} x ${height}`,
    width,
    height,
    layers: [
      fill(scenery(2, mapRoad), [0, 0, width, height], "xMidYMid slice"),
      badgeLayer(px(142), py(96)),
      ...SPOTS_SHOWN.flatMap((spot, i) => stageLayers(spot, ...corner(i))),
      childLayer("bimo", ...corner(2)),
      at([screenIcons.iconBack], 19, 17, 26 / 24),
      at(avatar("bimo"), width - 104 - 22 * (48 / 144), 6 + 8 * (48 / 144), 48 / 144),
      at([screenIcons.iconSettings], width - 41, 17, 26 / 24),
    ],
  };
}

// ResultScreen and BadgeScreen's art, without their boards.
const party: ArtView = {
  label: "3 star result, 844 x 390",
  width: 844,
  height: 390,
  layers: [
    ...shop(844, 390, 90, false),
    fill([confetti], [0, 0, 844, 300], "xMidYMin slice"),
    at([nenekCheer], 678, 300 - 130 * 1.42, 1.42),
    at(jar(9), 536, 390 - 18 - 100),
    ...oyenLayers(844 - 26 - 104, 390 - 14 - 104, 104),
    ...[0, 1, 2].map((i) =>
      at([star(i === 1 ? 104 : 82)], 118 + i * 96, i === 1 ? 40 : 60, i === 1 ? 1.04 : 0.82),
    ),
    at([starGold], 395, 52, 1.12),
  ],
};

function closedScreen(width: number, height: number): ArtView {
  const wide = width > 740;
  const nenekWidth = wide ? 150 : 116;
  const nenekX = wide ? 662 : 512;
  const behind = (wide ? 96 : 92) - 6;
  const bag = wide ? 56 : 48;
  return {
    label: `closed ${width} x ${height}`,
    width,
    height,
    layers: [
      ...shop(width, height, behind, evening),
      at([evening.closedSign], nenekX + (wide ? 30 : 12), 26),
      at([nenek], nenekX, height - behind - nenekWidth * 1.3, nenekWidth / 100),
      at(jar(5), wide ? 536 : 392, height - (wide ? 118 : 104), wide ? 1 : 76 / 84),
      ...oyenLayers(width - (wide ? 130 : 100), height - 14 - (wide ? 104 : 92), wide ? 104 : 92),
      ...[evening.bagServed, evening.bagServed, evening.bagMissing].map((drawing, i) =>
        at([drawing], (wide ? 160 : 110) + i * (bag + 14), 170 - (54 * bag) / 60, bag / 60),
      ),
    ],
  };
}

function turnPhone(width: number, height: number): ArtView {
  return {
    label: `turn the phone ${width} x ${height}`,
    width,
    height,
    layers: turnLayers(width, height, height > 740, true),
  };
}

const WHO = ["bimo", "tala"] as const;
const MOODS = ["calm", "determined"] as const;

export const artGroups: ReadonlyArray<ArtGroup> = [
  { title: "Map", background: "sky", views: [mapScreen(844, 390), mapScreen(640, 360)] },
  { title: "Logo", background: "sky", views: [alone("logo 400", [logo], 400)] },
  {
    title: "Stars, jar and badge",
    background: "cream",
    views: [
      ...[100, 25].flatMap((size) => [
        alone(`star ${size}`, [star(size)], size),
        alone(`empty ${size}`, [starEmpty(size)], size),
        alone(`gold ${size}`, [starGold], size),
      ]),
      ...[0, 1, 5, 12].map((coins) => alone(`jar ${coins}`, jar(coins), 84)),
      alone("badge 164", [badge], 164),
      alone("badge 58", [badge], 58),
    ],
  },
  {
    title: "Result and closed shop",
    background: "wall",
    views: [party, closedScreen(844, 390), closedScreen(640, 360)],
  },
  {
    title: "Bimo and Tala",
    background: "cream",
    views: [
      ...WHO.flatMap((who) => [
        ...MOODS.map((mood) => alone(`${who} ${mood}`, cousin(who, mood), 160)),
        alone(`${who} cheering`, cousin(who, "happy", true), 160),
      ]),
      ...WHO.map((who) => alone(`${who} map`, [(who === "bimo" ? bimo : tala).map], 100)),
      ...WHO.flatMap((who) =>
        [32, 48, 72].map((size) => alone(`${who} ${size}`, avatar(who, size), size)),
      ),
    ],
  },
  {
    title: "Opening",
    background: "wall",
    views: ([1, 2, 3, 4] as const).flatMap((picture) => [
      opening(picture, 844, 390),
      opening(picture, 640, 360),
    ]),
  },
  {
    title: "Opening art",
    background: "sky",
    views: [
      alone("warung from the road", [road], 422),
      alone("far queue", [farQueue], 120),
      ...WHO.flatMap((who) => [
        alone(`${who} rest, no apron`, cousin(who, "happy", false, PLAIN[who].body), 160),
        alone(`${who} cheering, no apron`, cousin(who, "happy", true, PLAIN[who].body), 160),
        alone(`${who} map, no apron`, [PLAIN[who].map], 100),
      ]),
      alone("nenek tired", [nenekTired], 172),
      alone("nenek with two aprons", [nenekGive], 260),
      alone("apron", [apron], 60),
      ...[84, 64, 54].map((width) => alone(`calculator ${width}`, calculator, width)),
      alone("candy", [candy], 78),
      ...[false, true].map((small) => ({
        label: small ? "thought bubble, small" : "thought bubble",
        width: small ? 204 : 244,
        height: small ? 87 : 95,
        whole: true,
        ...sum(0, 0, small),
      })),
    ],
  },
  {
    title: "Turn the phone",
    background: "wall",
    views: [turnPhone(390, 844), turnPhone(360, 640)],
  },
  {
    title: "Screen icons",
    background: "cream",
    views: Object.entries(screenIcons).map(([name, drawing]) => alone(name, [drawing], 48)),
  },
  ...marketShift,
  ...marketScreens,
  ...bakeryShift,
  ...bakeryScreens,
  ...minimarketShift,
  ...minimarketScreens,
  ...hypermarket,
  ...branch,
];
