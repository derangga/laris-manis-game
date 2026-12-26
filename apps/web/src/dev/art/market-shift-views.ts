// The art of the market shift, placed as the mockup places it.
import type { Drawing } from "@laris/art/format";
import { goodsPool } from "@laris/art/goods";
import { cash } from "@laris/art/market-cash";
import { marketCustomers, ownFaces, take } from "@laris/art/market-customers";
import * as goods from "@laris/art/market-goods";
import { heldNotes } from "@laris/art/market-held";
import * as market from "@laris/art/market-scene";
import { eyes, faceCalm, faceHappy, faceSad, regulars } from "@laris/art/regulars";
import { at, fill } from "../../ui/layers";
import type { Layer } from "../../ui/layers";
import type { ArtGroup, ArtView } from "./art-views";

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

// Goods share a 78 x 80 box, and their shadow reaches past it.
const good = (label: string, drawing: Drawing, width: number): ArtView => ({
  label,
  width,
  height: (80 * width) / 78,
  layers: [at([goodsPool, drawing], 0, 0, width / 78)],
  whole: true,
});

type Look = keyof typeof marketCustomers;
type Mood = "calm" | "sad" | "happy";
type Hands = "rest" | "pay" | "wave" | "take";

const FACES = { calm: faceCalm, sad: faceSad, happy: faceHappy };
const OWN: Partial<Record<Look, typeof FACES>> = ownFaces;

function body(look: Look, mood: Mood): Array<Drawing> {
  const { torso, head, cover } = marketCustomers[look];
  return [torso, head, eyes, (OWN[look] ?? FACES)[mood], cover];
}

function arms(look: keyof typeof take, hands: Hands, note: 10 | 20): Array<Drawing> {
  if (hands === "take") {
    return [take[look]];
  }
  const parts = { ...regulars, ...marketCustomers }[look];
  if (hands === "rest") {
    return [parts.restLeft, parts.restRight];
  }
  if (hands === "wave") {
    return [parts.restLeft, parts.waveUpper, parts.forearm];
  }
  // The shift tilts the note by -6 degrees, which a still layer cannot.
  return [parts.restLeft, parts.payArm, heldNotes[note], parts.thumb];
}

function person(label: string, drawings: ReadonlyArray<Drawing>): ArtView {
  const scale = 125 / 160;
  return {
    label,
    width: 125,
    height: 200 * scale,
    layers: [at(drawings, 0, 0, scale)],
    whole: true,
  };
}

const POSES = [
  ["calm", "rest", 10],
  ["sad", "rest", 10],
  ["happy", "pay", 10],
  ["happy", "pay", 20],
  ["happy", "wave", 10],
  ["happy", "take", 10],
] as const;

// MarketScene without its closing time. `sill` is as in ui/shop.ts.
function stall(width: number, height: number, sill: number, customer?: Look): ArtView {
  const sky = height - sill;
  const size = (height - 204) * 0.8;
  const stand = (drawings: ReadonlyArray<Drawing>): Array<Layer> =>
    customer ? [at(drawings, 66, height - 146 - size * 1.25, size / 160)] : [];
  return {
    label: `market ${width} x ${height}, counter ${sill + 6}`,
    width,
    height,
    layers: [
      fill([market.marketSky, market.marketStreet], [0, 0, width, sky], "xMidYMax slice"),
      fill([market.marketPostLeft], [0, 0, 30, sky], "none"),
      fill([market.marketPostRight], [width - 22, 0, 22, sky], "none"),
      fill([market.awningShade], [0, 30, width, 30], "none"),
      at([market.marketHang], 10, 40),
      ...stand(body(customer ?? "koki", "calm")),
      at([market.marketAwning], 0, 0),
      fill([market.counter], [0, height - sill - 6, width, 150], "none"),
      ...stand(arms(customer ?? "koki", "rest", 10)),
    ],
  };
}

// The boxes of MoneyDrawer and ChangeTray are CSS in the game. These stand in for them here only.
type Box = readonly [x: number, y: number, width: number, height: number];
const box = ([x, y, width, height]: Box, look: Omit<Drawing["paths"][number], "d">): Drawing => ({
  box: [x, y, width, height],
  pivot: [x, y],
  paths: [{ d: `M${x} ${y}h${width}v${height}h${-width}Z`, ...look }],
});
const border = { color: "ink", width: 3 } as const;

const VALUES = [1, 2, 5, 10, 20] as const;

function drawer(width: number): ArtView {
  const unit = (width - 24 - 20) / 5.84;
  const slots = VALUES.map((value, i) => ({
    value,
    left: 12 + Math.min(i, 3) * (unit + 5) + Math.max(i - 3, 0) * (unit * 1.42 + 5),
    wide: value < 10 ? unit : unit * 1.42,
  }));
  const coin = width > 430 ? 48 : 45;
  const note = width > 430 ? 82 : 74;
  return {
    label: `drawer ${width}`,
    width,
    height: 88,
    layers: [
      at([box([0, 0, width, 88], { fill: "wood-front", stroke: border })], 0, 0),
      ...slots.flatMap(({ value, left, wide }) => {
        const drawing = cash[value];
        const units = value < 10 ? 48 : 84;
        const size = value < 10 ? coin : note;
        const x = left + (wide - size) / 2;
        const y = 11 + (66 - (48 * size) / units) / 2 + 3;
        const behind = { ...drawing, paths: drawing.paths.map((p) => ({ ...p, opacity: 0.55 })) };
        return [
          at([box([left, 11, wide, 66], { fill: "panel", stroke: border })], 0, 0),
          at([behind], x + 4, y - 5, size / units),
          at([drawing], x, y, size / units),
        ];
      }),
    ],
  };
}

function tray(money: ReadonlyArray<1 | 2 | 5>): ArtView {
  const size = money.length > 6 ? 34 : 40;
  const gap = money.length > 6 ? (262 - size * money.length) / (money.length - 1) : 6;
  const dash = money.length ? {} : { stroke: { ...border, dash: [6, 4] } };
  return {
    label: `tray, ${money.length} pieces`,
    width: 280,
    height: 54,
    layers: [
      at(
        [
          box([0, 0, 280, 54], {
            fill: money.length ? "paper" : "tag-hidden",
            stroke: border,
            ...dash,
          }),
        ],
        0,
        0,
      ),
      ...money.map((value, i) =>
        at([cash[value]], 9 + i * (size + gap), 3 + (48 - size) / 2 - 1, size / 48),
      ),
    ],
    texts: money.length
      ? []
      : [{ text: "Taruh\u00a0kembalian\u00a0di\u00a0sini", x: 140, top: 10, size: 17 }],
  };
}

const LOOKS = ["ojek", "koki", "tante", "kakek", "adik"] as const;

export const marketShift: ReadonlyArray<ArtGroup> = [
  {
    title: "World 2: market",
    background: "cream",
    views: [
      stall(640, 360, 104),
      stall(640, 360, 144, "koki"),
      stall(844, 390, 144, "kakek"),
      stall(932, 430, 144, "tante"),
    ],
  },
  {
    title: "World 2: goods",
    background: "wood",
    views: [78, 56].flatMap((width) =>
      Object.entries(goods).map(([name, drawing]) => good(`${name} ${width}`, drawing, width)),
    ),
  },
  {
    title: "World 2: customers",
    background: "sky",
    views: [
      ...LOOKS.flatMap((look) =>
        POSES.map(([mood, hands, note]) =>
          person(`${look} ${mood}, ${hands}${hands === "pay" ? ` ${note}` : ""}`, [
            ...body(look, mood),
            ...arms(look, hands, note),
          ]),
        ),
      ),
      ...(["ibu", "kid", "bapak"] as const).map((look) => {
        const { torso, head, cover } = regulars[look];
        return person(`${look} take`, [torso, head, eyes, faceHappy, cover, take[look]]);
      }),
    ],
  },
  {
    title: "World 2: money",
    background: "wood",
    views: [
      ...VALUES.map((value) => alone(`cash ${value}`, [cash[value]], value < 10 ? 48 : 84)),
      ...([10, 20] as const).map((value) => alone(`held ${value}`, [heldNotes[value]], 70)),
      drawer(400),
      drawer(462),
      tray([]),
      tray([5, 2]),
      tray([1, 1, 1, 1, 1, 1, 1, 1, 1, 1]),
    ],
  },
];
