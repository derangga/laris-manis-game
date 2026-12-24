// The art that Solid screens show through <Art>, set up like the screens of the mockup.
import { badge } from "@laris/art/badge";
import {
  bagMissing,
  bagServed,
  closedSign,
  duskShade,
  duskSky,
  duskVillage,
  duskWindows,
  lamp,
  lampGlow,
  rollingDoor,
} from "@laris/art/closed";
import { avatar, bimo, tala } from "@laris/art/cousins";
import type { Drawing } from "@laris/art/format";
import { egg } from "@laris/art/goods";
import { jarBack, jarCoins, jarFront, jarPool } from "@laris/art/jar";
import { logo } from "@laris/art/logo";
import { mapAhead, mapBack, mapFront, mapWalked, marketGate } from "@laris/art/map";
import { nenek, nenekCheer } from "@laris/art/nenek";
import {
  apron,
  bimoPlain,
  calculatorOff,
  calculatorPool,
  candy,
  nenekGive,
  nenekTired,
  talaPlain,
  thoughtBubble,
} from "@laris/art/opening";
import { farQueue, road } from "@laris/art/opening-road";
import { oyenBody, oyenEyes, oyenPool, oyenTail } from "@laris/art/oyen";
import { eyes, faceCalm, faceSad, regulars } from "@laris/art/regulars";
import { awning, awningShade, backdrop, counter, postLeft, postRight } from "@laris/art/scene";
import * as screenIcons from "@laris/art/screen-icons";
import { stageLocked, stageNext, stagePlayed } from "@laris/art/stages";
import { confetti, star, starEmpty, starGold } from "@laris/art/stars";
import { phone, phoneArrow, phoneGuide, phonePaws } from "@laris/art/turn-phone";

// One <Art>, in CSS pixels of its view.
export type Layer = {
  readonly drawings: readonly Drawing[];
  readonly left: number;
  readonly top: number;
  readonly width: number;
  readonly height: number;
  readonly label?: string;
  readonly preserveAspectRatio?:
    | "none"
    | "xMaxYMax slice"
    | "xMidYMax slice"
    | "xMidYMid slice"
    | "xMidYMin slice";
};

// What a screen writes to the DOM on top of the art, centered on `x`.
export type Text = {
  readonly text: string;
  readonly x: number;
  readonly top: number;
  readonly size: number;
};

export type ArtView = {
  readonly label: string;
  readonly width: number;
  readonly height: number;
  readonly layers: readonly Layer[];
  readonly texts?: readonly Text[];
  // A screen cuts off what reaches past its edges. A part alone shows all of it.
  readonly whole?: boolean;
};

export type ArtGroup = {
  readonly title: string;
  readonly background: "sky" | "wood" | "wall" | "cream";
  readonly views: readonly ArtView[];
};

// Puts the drawings' own coordinate (0, 0) at (x, y), `scale` times as large.
function at(drawings: readonly Drawing[], x: number, y: number, scale = 1): Layer {
  const left = Math.min(...drawings.map(({ box }) => box[0]));
  const top = Math.min(...drawings.map(({ box }) => box[1]));
  const right = Math.max(...drawings.map(({ box }) => box[0] + box[2]));
  const bottom = Math.max(...drawings.map(({ box }) => box[1] + box[3]));
  return {
    drawings,
    left: x + left * scale,
    top: y + top * scale,
    width: (right - left) * scale,
    height: (bottom - top) * scale,
  };
}

// Fills a rectangle of the view, as a screen stretches or crops a background.
const fill = (
  drawings: readonly Drawing[],
  [left, top, width, height]: readonly [number, number, number, number],
  preserveAspectRatio: NonNullable<Layer["preserveAspectRatio"]>,
): Layer => ({ drawings, left, top, width, height, preserveAspectRatio });

function alone(label: string, drawings: readonly Drawing[], width: number): ArtView {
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

const jar = (coins: number) => [jarPool, jarBack, ...jarCoins.slice(0, coins), jarFront];
const oyen = [oyenPool, oyenTail, oyenBody, oyenEyes];

type Who = "bimo" | "tala";

function cousin(
  who: Who,
  mood: "calm" | "happy" | "determined",
  cheering = false,
  body: Drawing = (who === "bimo" ? bimo : tala).body,
) {
  const parts = who === "bimo" ? bimo : tala;
  const behind = who === "bimo" ? [bimo.cheerLeft, bimo.cheerRight] : [tala.cheerRight];
  const front = who === "bimo" ? [] : [tala.cheerHold];
  return [
    ...(cheering ? behind : []),
    body,
    parts.eyes,
    parts.cover,
    parts[mood],
    ...(who === "tala" ? [tala.pencil] : []),
    ...(cheering ? front : [parts.restLeft, parts.restRight]),
  ];
}

// The warung without the number panel, as ShopScene of the mockup.
function shop(width: number, height: number, sill: number, closing: boolean): Layer[] {
  const sky = height - sill;
  const view = "xMidYMax slice";
  const shutter = Math.round((height - sill - 6) * 0.3);
  const lampX = Math.round(width * 0.67);
  return [
    ...(closing
      ? [duskSky, duskVillage, duskWindows].map((drawing) =>
          fill([drawing], [0, 0, width, sky], view),
        )
      : [fill([backdrop], [0, 0, width, sky], view)]),
    ...(closing ? [at([rollingDoor], 0, 30 + shutter - 213)] : []),
    fill([postLeft], [0, 0, 30, sky], "none"),
    fill([postRight], [width - 26, 0, 26, sky], "none"),
    fill([awningShade], [0, 30, width, 30], "none"),
    at([awning], 0, 0),
    ...(width > 612 ? [at([awning], 612, 0)] : []),
    fill([counter], [0, height - sill - 6, width, 150], "none"),
    ...(closing
      ? [
          fill([duskShade], [0, height - sill, width, sill], "none"),
          at([lampGlow], lampX, 26),
          at([lamp], lampX, 26),
        ]
      : []),
  ];
}

const PLAIN = { bimo: bimoPlain, tala: talaPlain };
const calculator = [calculatorPool, calculatorOff];

// Nenek's sum with its bubble's top left at (left, top), as ThoughtBubble of the mockup.
function sum(left: number, top: number, small: boolean): { layers: Layer[]; texts: Text[] } {
  const [icon, size] = small ? [28, 24] : [34, 30];
  const [eggX, eggY, candyX, candyY, ...centers] = small
    ? [16, 15, 90, 20, 55, 75.7, 129, 149.3, 175.6]
    : [21, 16, 110.1, 22.2, 67.7, 92.8, 156.6, 181.3, 210.6];
  // Where the mockup's 62 x 70 view of the egg and 78 wide view of the candy start.
  const eggScale = icon / 70;
  const candyScale = icon / 78;
  return {
    layers: [
      at([thoughtBubble(small)], left, top),
      at(
        [egg],
        left + eggX + (icon - 62 * eggScale) / 2 - 8 * eggScale,
        top + eggY - 8 * eggScale,
        eggScale,
      ),
      at([candy], left + candyX, top + candyY - 6 * candyScale, candyScale),
    ],
    texts: ["3", "+", "2", "=", "5"].map((text, i) => ({
      text,
      x: left + centers[i]!,
      top: top + (small ? 12 : 16),
      size: i % 2 ? 24 : size,
    })),
  };
}

// The four pictures of OpeningScreen without their words, dots and buttons.
function opening(picture: 1 | 2 | 3 | 4, width: number, height: number): ArtView {
  const wide = width > 740;
  // `bottom` is the distance from the screen's bottom, as the mockup places its parts.
  const child = (who: Who, left: number, size: number, cheering = false, bottom = 90) =>
    at(
      cousin(who, "happy", cheering, PLAIN[who].body),
      left,
      height - bottom - size * 1.25,
      size / 160,
    );
  const walking = (who: Who, left: number, bottom: number, size: number) =>
    at(
      [PLAIN[who].map],
      left,
      height - bottom - Math.round(size * 1.775) + (24 * size) / 160,
      size / 160,
    );
  const grandma = (drawing: Drawing, left: number, size: number) =>
    at([drawing], left, height - 90 - size * 1.3, size / 100);
  const calculatorAt = (left: number) => {
    const size = wide ? 64 : 54;
    return at(calculator, left, height - 24 - size * 1.3, size / 92);
  };
  const thought = sum(wide ? 560 : 420, wide ? 66 : 48, !wide);

  const queue = (
    [
      [wide ? 286 : 218, wide ? 124 : 98, "kid", faceSad],
      [wide ? 168 : 124, wide ? 134 : 106, "bapak", faceCalm],
      [wide ? 34 : 20, wide ? 146 : 116, "ibu", faceSad],
    ] as const
  ).map(([left, size, look, face]) => {
    const { torso, head, cover, restLeft, restRight } = regulars[look];
    const hands = look === "ibu" ? [restLeft, restRight] : [];
    return at(
      [torso, head, eyes, face, cover, ...hands],
      left,
      height - 90 - size * 1.25,
      size / 160,
    );
  });

  const pictures: Record<typeof picture, () => Layer[]> = {
    1: () => [
      fill([road], [0, 0, width, height], wide ? "xMidYMax slice" : "xMaxYMax slice"),
      walking("tala", wide ? 214 : 128, wide ? 48 : 46, wide ? 96 : 86),
      walking("bimo", wide ? 330 : 226, wide ? 40 : 38, wide ? 96 : 86),
    ],
    2: () => [
      ...shop(width, height, 90, false),
      at([farQueue], wide ? 420 : 322, height - (wide ? 200 : 175), wide ? 1 : 92 / 120),
      queue[0]!,
      grandma(nenekTired, wide ? 560 : 436, wide ? 172 : 142),
      queue[1]!,
      queue[2]!,
      calculatorAt(wide ? 470 : 296),
    ],
    3: () => [
      ...shop(width, height, 90, false),
      child("bimo", wide ? 48 : 14, wide ? 138 : 108),
      child("tala", wide ? 214 : 138, wide ? 138 : 108),
      grandma(nenek, wide ? 416 : 288, wide ? 172 : 142),
      calculatorAt(wide ? 356 : 244),
      ...thought.layers,
    ],
    4: () => [
      ...shop(width, height, 90, false),
      child("bimo", wide ? 96 : 40, wide ? 138 : 112, true),
      child("tala", wide ? 610 : 484, wide ? 138 : 112, true),
      grandma(nenekGive, wide ? 336 : 252, wide ? 172 : 140),
    ],
  };
  return {
    label: `opening ${picture}, ${width} x ${height}`,
    width,
    height,
    layers: pictures[picture](),
    texts: picture === 3 ? thought.texts : [],
  };
}

const SPOTS = [
  { x: 200, y: 306, stage: stagePlayed, stars: 3 },
  { x: 326, y: 214, stage: stagePlayed, stars: 2 },
  { x: 466, y: 304, stage: stageNext, stars: 0 },
  { x: 586, y: 206, stage: stageLocked, stars: -1 },
];

// MapScreen without its words. The mockup crops its 844 x 390 drawing to fill the screen.
function mapScreen(width: number, height: number): ArtView {
  const scale = Math.max(width / 844, height / 390);
  const px = (x: number) => Math.round((width - 844 * scale) / 2 + x * scale);
  const py = (y: number) => Math.round((height - 390 * scale) / 2 + y * scale);
  return {
    label: `map ${width} x ${height}`,
    width,
    height,
    layers: [
      fill(
        [mapBack, ...mapWalked.slice(0, 3), ...mapAhead.slice(3), marketGate, mapFront],
        [0, 0, width, height],
        "xMidYMid slice",
      ),
      at([badge], px(142) - 29, py(96), 58 / 200),
      ...SPOTS.flatMap(({ x, y, stage, stars }) => {
        const left = px(x) - 42;
        const top = py(y) - 52;
        return [
          at([stage], left, top),
          ...(stars < 0 ? [] : [0, 1, 2]).map((i) =>
            at(
              [(i < stars ? star : starEmpty)(26.5)],
              left + 1 + i * 27.5,
              top + 60 + (i === 1 ? 5 : 0),
              0.265,
            ),
          ),
          ...(stars === 3 ? [at([starGold], left + 53, top - 8, 0.38)] : []),
        ];
      }),
      at([bimo.map], px(466) - 92, py(304) - 72 + (24 * 50) / 160, 50 / 160),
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
    at(oyen, 844 - 26 - 104, 390 - 14 - 104, 104 / 118),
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
      ...shop(width, height, behind, true),
      at([closedSign], nenekX + (wide ? 30 : 12), 26),
      at([nenek], nenekX, height - behind - nenekWidth * 1.3, nenekWidth / 100),
      at(jar(5), wide ? 536 : 392, height - (wide ? 118 : 104), wide ? 1 : 76 / 84),
      at(
        oyen,
        width - (wide ? 130 : 100),
        height - 14 - (wide ? 104 : 92),
        (wide ? 104 : 92) / 118,
      ),
      ...[bagServed, bagServed, bagMissing].map((drawing, i) =>
        at([drawing], (wide ? 160 : 110) + i * (bag + 14), 170 - (54 * bag) / 60, bag / 60),
      ),
    ],
  };
}

function turnPhone(width: number, height: number): ArtView {
  const tall = height > 740;
  const oyenWidth = tall ? 306 : 212;
  const phoneWidth = tall ? 372 : 270;
  const scale = phoneWidth / 320;
  const x = width / 2;
  const y = height - (tall ? 119 : 126) - 110 * scale;
  return {
    label: `turn the phone ${width} x ${height}`,
    width,
    height,
    layers: [
      ...shop(width, height, (tall ? 262 : 236) - 6, false),
      at(oyen, x - oyenWidth * 0.63, height - (tall ? 240 : 212) - oyenWidth, oyenWidth / 118),
      at([phoneGuide, phone, phonePaws, phoneArrow], x, y, scale),
    ],
  };
}

const WHO = ["bimo", "tala"] as const;
const MOODS = ["calm", "determined"] as const;

export const artGroups: readonly ArtGroup[] = [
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
];
