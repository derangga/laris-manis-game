import type { Drawing } from "@laris/art/format";
import { goodsPool } from "@laris/art/goods";
import {
  bundleWrap,
  conveyorBelt,
  magnifier,
  scannerBody,
  scannerLight,
  scannerScreen,
} from "@laris/art/minimarket-belt";
import { heldNote100, uang100 } from "@laris/art/minimarket-cash";
import { minimarketCustomers, takeMinimarket } from "@laris/art/minimarket-customers";
import {
  apel,
  beras,
  biskuit,
  deterjen,
  minyak,
  sampo,
  susu,
  tisu,
} from "@laris/art/minimarket-goods";
import {
  minimarketAwning,
  minimarketDoor,
  minimarketDoorEvening,
  minimarketFlags,
  minimarketGlow,
  minimarketHang,
  minimarketPostLeft,
  minimarketPostRight,
  minimarketRoom,
  minimarketSign,
  minimarketSky,
  minimarketTown,
} from "@laris/art/minimarket-scene";
import { eyes, faceCalm, faceHappy, faceSad } from "@laris/art/regulars";
import { awningShade, counter } from "@laris/art/scene";
import type { Text } from "../../opening/art";
import { at, fill } from "../../ui/layers";
import type { Layer } from "../../ui/layers";
import { alone } from "./alone";
import type { ArtGroup, ArtView } from "./art-views";

const GOODS = { apel, susu, biskuit, tisu, sampo, deterjen, minyak, beras };
type Kind = keyof typeof GOODS;
const KINDS = ["apel", "susu", "biskuit", "tisu", "sampo", "deterjen", "minyak", "beras"] as const;

// The mockup's MinimarketScene, with its counter 110 high.
function shop(width: number, height: number, evening: boolean, sign = true): ArtView {
  const sill = 104;
  const above = height - sill;
  const street = evening
    ? [minimarketDoorEvening, ...(sign ? [minimarketSign] : [])]
    : [minimarketSky, minimarketTown, minimarketDoor];
  return {
    label: `minimarket ${width} x ${height}${evening ? ", evening" : ""}${sign ? "" : ", no sign"}`,
    width,
    height,
    layers: [
      fill([minimarketRoom, ...street], [0, 0, width, above], "xMidYMax slice"),
      ...(evening
        ? [fill([minimarketGlow], [0, 0, width, height], "none"), at([minimarketFlags], 0, 4)]
        : []),
      fill([minimarketPostLeft], [0, 0, 30, above], "none"),
      fill([minimarketPostRight], [width - 26, 0, 26, above], "none"),
      fill([awningShade], [0, 30, width, 30], "none"),
      at([minimarketAwning], 0, 0),
      fill([counter], [0, height - 110, width, 150], "none"),
    ],
  };
}

// One item, `size` wide, with its goods box's top left at (x, y).
const piece = (kind: Kind, x: number, y: number, size: number): Layer =>
  at([GOODS[kind]], x, y, size / 78);

function goodsView(kind: Kind, width: number, pool: boolean): ArtView {
  return {
    label: `${kind} ${width}${pool ? " with its shadow" : ""}`,
    width,
    height: (width * 80) / 78,
    layers: [...(pool ? [at([goodsPool], 0, 0, width / 78)] : []), piece(kind, 0, 0, width)],
    whole: true,
  };
}

const FACES = { calm: faceCalm, sad: faceSad, happy: faceHappy };
const POSES = [
  ["calm", "none"],
  ["calm", "rest"],
  ["sad", "rest"],
  ["happy", "rest"],
  ["happy", "pay"],
  ["happy", "take"],
  ["happy", "wave"],
] as const;

type Look = keyof typeof minimarketCustomers;
const LOOKS = ["satpam", "dino", "lari", "koper", "pantai"] as const;

function arms(look: Look, hands: (typeof POSES)[number][1]): Array<ReadonlyArray<Drawing>> {
  const parts = minimarketCustomers[look];
  return {
    none: [],
    rest: [[parts.restLeft, parts.restRight]],
    pay: [[parts.restLeft, parts.payArm], [heldNote100], [parts.thumb]],
    take: [[takeMinimarket[look]]],
    wave: [[parts.restLeft, parts.waveUpper, parts.forearm]],
  }[hands];
}

function customerView(look: Look, [mood, hands]: (typeof POSES)[number], width = 160): ArtView {
  const { torso, head, cover } = minimarketCustomers[look];
  const scale = width / 160;
  return {
    label: `${look} ${mood}, ${hands}${width < 160 ? `, ${width}` : ""}`,
    width,
    height: width * 1.25,
    layers: [[torso, head, eyes, FACES[mood], cover], ...arms(look, hands)].map((drawings) =>
      at(drawings, 0, 0, scale),
    ),
    whole: true,
  };
}

// BeltItem's beltSize on a wide screen: where the pieces of one item stand.
function pieces(count: number, bundle: boolean) {
  const size = bundle ? 62 : 76;
  const step = Math.round(size * 0.76);
  const rows = count > 3 ? 2 : 1;
  const columns = rows > 1 ? Math.ceil(count / 2) : count;
  const tall = (size * 80) / 78;
  const inner = size + (columns - 1) * step;
  const width = Math.max(inner, bundle ? 84 : 56);
  const height = Math.round(tall + (rows - 1) * Math.round(size * 0.52));
  const spots = Array.from({ length: count }, (_, i) => {
    const back = rows > 1 && i < columns;
    const column = back || rows < 2 ? i : i - columns;
    const shift = rows > 1 && !back ? ((columns - (count - columns)) * step) / 2 : 0;
    return {
      x: (width - inner) / 2 + shift + column * step,
      y: back ? 0 : height - tall,
    };
  });
  return { size, width, height, spots };
}

// The price tag is CSS: a small piece and the price (or the magnifier and "?") stand for it.
function itemView(kind: Kind, count: number, price?: number, search = false): ArtView {
  const bundle = count > 1;
  const { size, width, height, spots } = pieces(count, bundle);
  const top = height + 8;
  return {
    label: `${count} ${kind}${search ? ", on the shelf" : ""}`,
    width,
    height: height + 46,
    layers: [
      fill([goodsPool], [width * 0.06, height - 14, width, 22], "none"),
      ...(bundle ? [at([bundleWrap(width, height)], 0, 0)] : []),
      ...spots.map(({ x, y }) => piece(kind, x, y, size)),
      ...(bundle ? [piece(kind, width / 2 - 34, top + 4, 25)] : []),
      ...(search ? [at([magnifier], width / 2 - 26, top + 6, 21 / 24)] : []),
    ],
    texts: [{ text: `${price ?? "?"}`, x: width / 2 + (bundle || search ? 10 : 0), top, size: 28 }],
    whole: true,
  };
}

const READINGS = [
  { reading: "", light: "red", screen: "key-soft" },
  { reading: "6", light: "patience-good", screen: "answer-right" },
  { reading: "35", light: "patience-good", screen: "answer-right" },
  { reading: "?", light: "red", screen: "tag-hidden" },
] as const;

function scannerView({ reading, light, screen }: (typeof READINGS)[number], width = 54): ArtView {
  const scale = width / 54;
  const text: Text = { text: reading, x: width / 2, top: scale, size: 20 * scale };
  return {
    label: `scanner ${width}, ${reading || "empty"}`,
    width,
    height: 92 * scale,
    layers: [at([scannerBody, scannerLight(light), scannerScreen(screen)], 0, 0, scale)],
    texts: [text],
    whole: true,
  };
}

function beltView(width: number): ArtView {
  return {
    label: `conveyor belt ${width}`,
    width,
    height: 52,
    layers: [at([conveyorBelt(width)], 0, 0)],
    whole: true,
  };
}

const SHELF = [
  ["tisu", 9],
  ["deterjen", 14],
  ["minyak", 18],
  ["beras", 35],
  ["susu", 6],
  ["sampo", 13],
] as const;

// Stands in for the CSS of PriceShelf, so that the goods are seen at its size.
function shelfBack(width: number, height: number): Drawing {
  const board = (y: number) => [
    { d: `M0 ${y}H${width}V${y + 6}H0Z`, fill: "mini-shelf" as const },
    { d: `M0 ${y + 6}H${width}V${y + 43}H0Z`, fill: "mini-strip" as const },
    { d: `M0 ${y + 43}H${width}V${y + 46}H0Z`, fill: "mini-shelf-shade" as const },
  ];
  return {
    box: [0, 0, width, height],
    pivot: [0, 0],
    paths: [{ d: `M0 52H${width}V${height}H0Z`, fill: "mini-wall" }, ...board(128), ...board(248)],
  };
}

function shelfView(): ArtView {
  const column = (250 - 8) / 3;
  const spots = SHELF.map(([kind, price], i) => ({
    kind,
    price,
    x: 4 + column * ((i % 3) + 0.5),
    // The bottom of the cell, less its padding and the 40 of the tag.
    tag: 52 + 120 * (Math.floor(i / 3) + 1) - 42,
  }));
  return {
    label: "price shelf 250 x 304, frame and tags left to CSS",
    width: 250,
    height: 304,
    layers: [
      at([shelfBack(250, 304)], 0, 0),
      ...spots.map(({ kind, x, tag }) => piece(kind, x - 28, tag - 59, 56)),
    ],
    texts: spots.map(({ price, x, tag }) => ({ text: `${price}`, x, top: tag + 3, size: 28 })),
    whole: true,
  };
}

export const minimarketShift: ReadonlyArray<ArtGroup> = [
  {
    title: "Minimarket shop",
    background: "cream",
    views: [
      shop(844, 390, false),
      shop(844, 390, true),
      shop(640, 360, false),
      shop(640, 360, true, false),
      alone("hanging snacks", [minimarketHang], 38),
    ],
  },
  {
    title: "Minimarket goods",
    background: "cream",
    views: KINDS.flatMap((kind) => [
      goodsView(kind, 25, false),
      goodsView(kind, 56, false),
      goodsView(kind, 78, true),
      goodsView(kind, 156, false),
    ]),
  },
  {
    title: "Minimarket customers",
    background: "sky",
    views: LOOKS.flatMap((look) => [
      ...POSES.map((pose) => customerView(look, pose)),
      customerView(look, ["calm", "none"], 85),
    ]),
  },
  {
    title: "Note of 100",
    background: "cream",
    views: [alone("uang100 84", [uang100], 84), alone("held note of 100", [heldNote100], 77)],
  },
  {
    title: "Belt items",
    background: "cream",
    views: [
      itemView("susu", 2),
      itemView("susu", 3, 6),
      itemView("minyak", 1, 18),
      itemView("beras", 1, undefined, true),
      itemView("biskuit", 5, 9),
      itemView("tisu", 4, 9),
      itemView("apel", 1, 3),
      itemView("deterjen", 1),
    ],
  },
  {
    title: "Belt and scanner",
    background: "cream",
    views: [
      beltView(284),
      beltView(458),
      ...READINGS.map((reading) => scannerView(reading)),
      ...READINGS.map((reading) => scannerView(reading, 48)),
      alone("magnifier 21", [magnifier], 21),
    ],
  },
  { title: "Price shelf", background: "cream", views: [shelfView()] },
];
