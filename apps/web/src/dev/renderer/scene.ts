import { fastStart, thereAndBack } from "@laris/renderer/easing";
import type { Sprite, Tile } from "@laris/renderer/sprite";
import { present } from "../../present";
import { customers } from "./customers";
import { ellipse, rect, tile } from "./shapes";

export const PANEL_WIDTH = 232;

// Design units: CSS pixels on a phone. `width` is the scene's, left of the number panel.
export type Layout = { width: number; height: number; wide: boolean };
export type View = { width: number; height: number };

// 1 unit is 1 CSS pixel on a phone. A smaller screen shrinks the 640 x 360 design, a larger one grows it.
export function viewSize(cssWidth: number, cssHeight: number): View {
  const scale = Math.min(cssWidth / 640, cssHeight / 360, Math.max(1, cssHeight / 390));
  return { width: cssWidth / scale, height: cssHeight / scale };
}

export function layoutOf(view: View): Layout {
  const width = view.width - PANEL_WIDTH;
  return { width, height: view.height, wide: width > 505 };
}

// Two rows of five on the counter, each slot with its top left corner.
export function itemSlots({ height, wide }: Layout) {
  const slot = wide ? { width: 86, height: 64 } : { width: 56, height: 56 };
  const gap = wide ? 8 : 2;
  const left = wide ? 12 : 3;
  const top = height - (wide ? 134 : 122);
  return Array.from({ length: 10 }, (_, i) => ({
    ...slot,
    x: left + (i % 5) * (slot.width + gap),
    y: top + Math.floor(i / 5) * (slot.height + (wide ? 2 : 4)),
  }));
}

const block = (fill: string) => tile([0, 0, 4, 4], [0, 0], [{ d: rect(0, 0, 4, 4), fill }]);
const sky = block("#6fd0da");
const panel = block("#0e4b4f");
const panelEdge = block("#f4c542");

const backdrop = tile(
  [0, 0, 612, 250],
  [306, 250],
  [
    { d: rect(0, 0, 612, 250), fill: "#6fd0da" },
    { d: rect(0, 90, 612, 160), fill: "#ddf5ea" },
    {
      d: "M0 158C70 118 140 128 200 150C270 108 350 116 420 146C490 116 560 122 612 146V250H0Z",
      fill: "#b4e0cb",
    },
    {
      d: "M0 178C50 156 110 160 160 176C230 152 300 160 350 174C430 150 540 156 612 174V250H0Z",
      fill: "#93d0ae",
    },
    { d: rect(204, 148, 88, 102), fill: "#f6e6c6" },
    { d: "M192 150L216 120H282L304 150Z", fill: "#e3a184" },
    { d: rect(392, 156, 78, 94), fill: "#cfe6de" },
    { d: "M382 158L402 132H462L482 158Z", fill: "#de9a7c" },
  ],
);

const counter = tile(
  [0, 0, 612, 150],
  [0, 0],
  [
    { d: rect(0, 0, 612, 106), fill: "#f6be3a" },
    {
      d: "M118 0L57 100H55L116 0ZM212 0L185 100H183L210 0ZM305 0H307V100H305ZM402 0L429 100H427L400 0ZM496 0L557 100H555L494 0Z",
      fill: "#d18e12",
    },
    { d: rect(0, 0, 612, 4), fill: "#ffe08a" },
    { d: rect(0, 96, 612, 10), fill: "#ffe08a" },
    { d: rect(0, 106, 612, 44), fill: "#c8780f" },
    { d: [100, 203, 306, 409, 512].map((x) => rect(x, 106, 3, 44)).join(""), fill: "#b0660a" },
  ],
);

// Placeholder items in a 64 x 64 box, told apart by shape and color.
const ITEMS: ReadonlyArray<readonly [fill: string, d: string]> = [
  ["#f3d2b0", ellipse(32, 32, 22, 28)],
  ["#d3322b", "M10 8L16 4L22 8L28 4L34 8L40 4L46 8L54 4V60H10Z"],
  ["#3b2313", "M26 4H38V18C46 22 48 28 48 34V60H16V34C16 28 18 22 26 18Z"],
  ["#e9559a", rect(6, 18, 52, 36)],
  ["#ffd84a", "M10 14C12 44 30 58 58 46C40 46 26 34 22 10Z"],
  ["#2c7a50", "M32 4L60 56H4Z"],
  ["#2a62b8", "M32 4L60 32L32 60L4 32Z"],
  ["#7a3fa0", "M18 8H46L60 32L46 56H18L4 32Z"],
  ["#ef7d1a", ellipse(32, 34, 28, 26)],
  // A ring: the inner circle runs the other way round, so it stays empty.
  ["#ffffff", `${ellipse(32, 32, 28, 28)}M20 32a12 12 0 1 1 24 0a12 12 0 1 1-24 0Z`],
];
const items: ReadonlyArray<Tile> = ITEMS.map(([fill, d]) =>
  tile(
    [0, 0, 64, 64],
    [32, 32],
    [
      { d: ellipse(36, 58, 28, 6), fill: "rgba(104, 56, 0, 0.4)" },
      { d, fill },
    ],
  ),
);

const coin = tile(
  [0, 0, 30, 20],
  [15, 10],
  [
    { d: "M1 7V13C1 22 29 22 29 13V7Z", fill: "#e0a100" },
    { d: ellipse(15, 7, 14, 6), fill: "#ffd84a" },
    { d: ellipse(15, 7, 8, 3), fill: "#e0a100" },
  ],
);
export const sceneTiles: ReadonlyArray<Tile> = [
  sky,
  panel,
  panelEdge,
  backdrop,
  counter,
  ...items,
  coin,
];

const MARK = [0.5, 0.5, 0.5, 0.6] as const;

// Each hopping coin goes up 46px in 0.24s and comes down again, then rests until its next turn.
const HOP = { up: 46, seconds: 0.48, every: 1.2, apart: 0.4 };

// `turn` is 0 for the first coin to hop.
function hopHeight(turn: number, milliseconds: number) {
  const since = (milliseconds / 1000 - turn * HOP.apart) % HOP.every;
  const phase = (since < 0 ? since + HOP.every : since) / HOP.seconds;
  return phase < 1 ? HOP.up * fastStart(thereAndBack(phase)) : 0;
}

// One tile drawn `w` by `h` from the top at `x`.
const stretch = (piece: Tile, x: number, w: number, h: number): Sprite => ({
  tile: piece,
  x,
  y: 0,
  scaleX: w / piece.box[2],
  scaleY: h / piece.box[3],
});

// `taps` maps a tapped item to the time its press ends. The caller keeps it, so it outlives a resize.
export function createScene(view: View, taps = new Map<number, number>()) {
  const layout = layoutOf(view);
  const { width, height } = layout;
  const cover = Math.max(1, width / 612);
  const background: Array<Sprite> = [
    stretch(sky, 0, width, height),
    { tile: backdrop, x: width / 2, y: height - 144, scaleX: cover, scaleY: cover },
  ];
  const table: Sprite = { tile: counter, x: 0, y: height - 150, scaleX: width / 612 };
  const slots = itemSlots(layout);
  const goods = slots.map((slot, i): Sprite => {
    const scale = slot.height / 64;
    return {
      tile: present(items[i], "an item's tile"),
      x: slot.x + slot.width / 2,
      y: slot.y + slot.height / 2,
      scaleX: scale,
      scaleY: scale,
    };
  });
  // Stacked coins take as many columns as the room right of the items allows, down to one.
  const room = width - Math.max(...slots.map((slot) => slot.x + slot.width));
  const columns = Math.max(1, Math.min(3, Math.floor(room / 31)));
  const coins = Array.from({ length: 10 }, (_, i): Sprite => ({
    tile: coin,
    x: width - 16 - (i % columns) * 31,
    y: height - 16 - Math.floor(i / columns) * 8,
  }));
  const side = [
    stretch(panel, width, view.width - width, height),
    stretch(panelEdge, width, 5, height),
  ];
  const sprites: Array<Sprite> = [];

  // The list is reused, so read it before the next call.
  const frame = (time: number, still = false): ReadonlyArray<Sprite> => {
    const people = customers(time, layout);
    sprites.length = 0;
    sprites.push(
      ...background,
      ...people.behind,
      table,
      ...people.front,
      ...goods.map((item, i): Sprite => {
        const until = taps.get(i);
        if (until === undefined) {
          return item;
        }
        return { ...item, y: item.y - (time < until ? 5 : 0), tint: MARK };
      }),
      // The last three lie on top of their stacks, so they are the ones that hop.
      ...coins.map((lying, i): Sprite => {
        const turn = i - (coins.length - 3);
        return still || turn < 0 ? lying : { ...lying, y: lying.y - hopHeight(turn, time) };
      }),
      ...side,
    );
    return sprites;
  };

  return {
    // The items where they rest, in draw order.
    targets: goods,
    frame,
    // `time` is on the frame clock. A still item is marked but does not move.
    tap(item: number, time: number, still: boolean) {
      taps.set(item, still ? 0 : time + 120);
    },
  };
}
