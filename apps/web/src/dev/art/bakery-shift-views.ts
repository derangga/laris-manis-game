import { cake1, cake2, cake3, cakeGap1, cakeGap2, cakeGap3 } from "@laris/art/bakery-cake";
import { cakeStand, cakeTop } from "@laris/art/bakery-cake";
import { heldNote50, uang50 } from "@laris/art/bakery-cash";
import { bakeryCustomers } from "@laris/art/bakery-customers";
import { bolu, cokelat, donat, sus, tawar } from "@laris/art/bakery-goods";
import { breadTray, giftBox, nameSign, openBox } from "@laris/art/bakery-packing";
import { packingBox, plate } from "@laris/art/bakery-packing";
import {
  bakeryAwning,
  bakeryGarland,
  bakeryHang,
  bakeryPostLeft,
  bakeryPostRight,
  bakeryRoom,
  bakerySky,
  bakeryTown,
  bakeryWindow,
} from "@laris/art/bakery-scene";
import { packingSlots, traySlots } from "@laris/art/bakery-slots";
import type { Drawing } from "@laris/art/format";
import { goodsPool } from "@laris/art/goods";
import { eyes, faceCalm, faceHappy, faceSad } from "@laris/art/regulars";
import { awningShade, counter } from "@laris/art/scene";
import type { Text } from "../../opening/sum";
import { at, fill } from "../../ui/layers";
import type { Layer } from "../../ui/layers";
import { alone } from "./alone";
import type { ArtGroup, ArtView } from "./art-views";

const GOODS = { sus, donat, cokelat, tawar, bolu };
type Kind = keyof typeof GOODS;

// The mockup's BakeryScene by day, with its counter 110 high.
function shop(width: number, height: number, wedding: boolean): ArtView {
  const sill = 104;
  const above = height - sill;
  return {
    label: `bakery ${width} x ${height}${wedding ? ", wedding" : ""}`,
    width,
    height,
    layers: [
      fill(
        [bakeryRoom, bakerySky, bakeryTown, bakeryWindow],
        [0, 0, width, above],
        "xMidYMax slice",
      ),
      ...(wedding ? [at([bakeryGarland], 0, 6)] : []),
      fill([bakeryPostLeft], [0, 0, 30, above], "none"),
      fill([bakeryPostRight], [width - 26, 0, 26, above], "none"),
      fill([awningShade], [0, 30, width, 30], "none"),
      at([bakeryAwning], 0, 0),
      fill([counter], [0, height - 110, width, 150], "none"),
    ],
  };
}

// One piece of bread, `size` wide, with its goods box's top left at (x, y).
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
  ["happy", "wave"],
] as const;

type Look = keyof typeof bakeryCustomers;

function arms(look: Look, hands: (typeof POSES)[number][1]): Array<ReadonlyArray<Drawing>> {
  const parts = bakeryCustomers[look];
  return {
    none: [],
    rest: [[parts.restLeft, parts.restRight]],
    pay: [[parts.restLeft, parts.payArm], [heldNote50], [parts.thumb]],
    wave: [[parts.restLeft, parts.waveUpper, parts.forearm]],
  }[hands];
}

function customerView(look: Look, [mood, hands]: (typeof POSES)[number]): ArtView {
  const { torso, head, cover } = bakeryCustomers[look];
  return {
    label: `${look} ${mood}, ${hands}`,
    width: 160,
    height: 200,
    layers: [[torso, head, eyes, FACES[mood], cover], ...arms(look, hands)].map((drawings) =>
      at(drawings, 0, 0),
    ),
    whole: true,
  };
}

// BreadGroup, for a counter with one kind.
type Group = { kind: Kind; count: number; price?: number; boxes?: number; wide?: boolean };

type Stack = {
  width: number;
  height: number;
  base?: number;
  size: number;
  slots: Array<readonly [number, number]>;
};

function boxCell(boxes: number, wide: boolean) {
  if (wide) {
    return 28;
  }
  return boxes > 1 ? 17 : 23;
}

function fullBox(boxes: number, wide: boolean): Stack {
  const cell = boxCell(boxes, wide);
  return {
    width: cell * 5 + 14,
    height: cell * 2 + 20,
    size: cell,
    slots: Array.from({ length: 10 }, (_, i) => [
      7 + (i % 5) * cell,
      5 + Math.floor(i / 5) * (cell + 1),
    ]),
  };
}

// BreadGroup's layouts: how many stand on a row and how large they are.
function columns(rest: number, boxes: number) {
  if (boxes > 1) {
    return Math.min(2, rest);
  }
  if (boxes === 0) {
    return Math.min(5, rest);
  }
  if (rest > 6) {
    return 5;
  }
  if (rest > 2) {
    return Math.ceil(rest / 2);
  }
  return rest;
}

function pieceSize(rest: number, cols: number, boxes: number, wide: boolean) {
  if (boxes > 1) {
    return wide ? 40 : 25;
  }
  if (boxes === 1 && cols > 3) {
    return wide ? 42 : 25;
  }
  if (boxes === 1) {
    return wide ? 46 : 34;
  }
  if (rest <= 3) {
    return wide ? 74 : 66;
  }
  return wide ? 50 : 44;
}

function rowStep(boxes: number, wide: boolean) {
  if (boxes > 0) {
    return 0.66;
  }
  return wide ? 0.74 : 0.8;
}

function loose(rest: number, boxes: number, wide: boolean): Stack {
  const cols = columns(rest, boxes);
  const rows = Math.ceil(rest / cols);
  const size = pieceSize(rest, cols, boxes, wide);
  const up = Math.round(size * rowStep(boxes, wide));
  return {
    width: cols * size + 14,
    height: Math.round(size * 1.03) + up * (rows - 1) + 6,
    base: 22 + up * (rows - 1),
    size,
    slots: Array.from({ length: rest }, (_, i) => [
      7 + (i % cols) * size,
      Math.floor(i / cols) * up,
    ]),
  };
}

function groupView({ kind, count, price, boxes = 0, wide = false }: Group): ArtView {
  const rest = count - boxes * 10;
  const stacks = [
    ...Array.from({ length: boxes }, () => fullBox(boxes, wide)),
    ...(rest > 0 ? [loose(rest, boxes, wide)] : []),
  ];
  const width = stacks.reduce((sum, stack) => sum + stack.width + 6, -6);
  const height = Math.max(...stacks.map((stack) => stack.height));
  const layers: Array<Layer> = [];
  let left = 0;
  for (const stack of stacks) {
    const top = height - stack.height;
    const under =
      stack.base === undefined
        ? at([openBox(stack.width, stack.height)], left, top)
        : at([plate(stack.width, stack.base)], left, height - stack.base);
    layers.push(
      fill([goodsPool], [left + stack.width * 0.03, height - 17, stack.width * 1.04, 26], "none"),
      under,
      ...stack.slots.map(([x, y]) => piece(kind, left + x, top + y, stack.size)),
    );
    left += stack.width + 6;
  }
  // The price tag is left to the screen: a small piece and the price stand for it.
  layers.push(piece(kind, width / 2 - 26, height + 11, 28));
  return {
    label: `${count} ${kind}${wide ? ", wide" : ""}`,
    width,
    height: height + 46,
    layers,
    texts: [{ text: `${price ?? "?"}`, x: width / 2 + 16, top: height + 9, size: 28 }],
    whole: true,
  };
}

function trayView(kind: Kind, count: number, width = 84): ArtView {
  return {
    label: `tray of ${count} ${kind}, ${width}`,
    width,
    height: 82,
    layers: [
      at([breadTray(width)], 0, 0),
      ...traySlots(count, width).map(({ x, y, size }) => piece(kind, x, y, size)),
    ],
    texts: [{ text: `${count}`, x: width / 2, top: 44, size: 28 }],
    whole: true,
  };
}

function packingView(kind: Kind, count: number, width = 280, closed = false): ArtView {
  return {
    label: `packing box ${width}, ${count}${closed ? ", closed" : ""}`,
    width,
    height: 60,
    layers: [
      at([packingBox(width, closed)], 0, 0),
      ...packingSlots(width)
        .slice(0, count)
        .map(({ x, y, size }) => piece(kind, x, y, size)),
    ],
    whole: true,
  };
}

const TIERS: ReadonlyArray<readonly [gap: Drawing, tier: Drawing]> = [
  [cakeGap1, cake1],
  [cakeGap2, cake2],
  [cakeGap3, cake3],
];

function cakeView(tiers: number): ArtView {
  const width = 92;
  return {
    label: `cake, ${tiers} tiers`,
    width,
    height: 120,
    layers: [
      at(
        [
          cakeStand,
          ...TIERS.map(([gap, tier], i) => (i < tiers ? tier : gap)),
          ...(tiers > 2 ? [cakeTop] : []),
        ],
        0,
        4,
      ),
    ],
    whole: true,
  };
}

function signView(name: string, width: number): ArtView {
  const text: Text = { text: name, x: width / 2, top: 0, size: 16 };
  return {
    label: `name sign, ${name}`,
    width,
    height: 30,
    layers: [at([nameSign(width)], 0, 0)],
    texts: [text],
    whole: true,
  };
}

export const bakeryShift: ReadonlyArray<ArtGroup> = [
  {
    title: "Bakery shop",
    background: "cream",
    views: [
      shop(844, 390, false),
      shop(844, 390, true),
      shop(640, 360, false),
      shop(640, 360, true),
      alone("hanging bread", [bakeryHang], 40),
    ],
  },
  {
    title: "Bakery goods",
    background: "cream",
    views: (["sus", "donat", "cokelat", "tawar", "bolu"] as const).flatMap((kind) => [
      goodsView(kind, 56, false),
      goodsView(kind, 78, false),
      goodsView(kind, 78, true),
    ]),
  },
  {
    title: "Bakery customers",
    background: "sky",
    views: (["pos", "guru", "kribo", "mempelai", "pengantin"] as const).flatMap((look) =>
      POSES.map((pose) => customerView(look, pose)),
    ),
  },
  {
    title: "Note of 50",
    background: "cream",
    views: [alone("uang50 84", [uang50], 84), alone("held note of 50", [heldNote50], 68)],
  },
  {
    title: "Bread groups",
    background: "wood",
    views: [
      groupView({ kind: "bolu", count: 3, price: 10 }),
      groupView({ kind: "donat", count: 6 }),
      groupView({ kind: "tawar", count: 9, price: 5 }),
      groupView({ kind: "donat", count: 13, boxes: 1, price: 3 }),
      groupView({ kind: "sus", count: 24, boxes: 2, price: 2 }),
      groupView({ kind: "donat", count: 10, price: 3, wide: true }),
    ],
  },
  {
    title: "Trays",
    background: "wood",
    views: [
      trayView("donat", 3),
      trayView("sus", 7),
      trayView("cokelat", 4),
      trayView("tawar", 6, 104),
      ...[1, 2, 3, 4, 5, 6, 7, 8, 9].map((count) => trayView("bolu", count, 75)),
    ],
  },
  {
    title: "Packing box",
    background: "wood",
    views: [
      ...[0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10].map((count) => packingView("donat", count)),
      packingView("donat", 10, 280, true),
      packingView("sus", 7, 446),
    ],
  },
  {
    title: "Gift box, cake and name sign",
    background: "wall",
    views: [
      alone("gift box 62", [giftBox], 62),
      alone("gift box 110", [giftBox], 110),
      ...[0, 1, 2, 3].map((tiers) => cakeView(tiers)),
      signView("Pak\u00a0Pos", 84),
      signView("Mbak\u00a0Ayu", 100),
    ],
  },
];
