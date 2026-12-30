// Every position of the shift screen, in design units (CSS pixels on the approved phone).
// The arithmetic is the mockup's: ShiftScreen in design/bundle.js.
import type { Sprite } from "@laris/renderer/sprite";
import { PANEL_WIDTH, screenFor } from "../ui/screen";

export { PANEL_WIDTH };
// The smallest thing a player taps, in CSS pixels (rules: Layout).
export const SMALLEST = 48;

// Waiting customers are this much of the served one (rules: Layout).
export const QUEUE_SIZE = 0.68;

export type Point = { readonly x: number; readonly y: number };
export type Rect = Point & { readonly width: number; readonly height: number };

export type Layout = ReturnType<typeof layoutFor>;

export type Bubble = Point & {
  readonly maxWidth: number;
  // It is over the customer, and grows up from here in place of down from `y`.
  readonly bottom?: number;
  // Where it is for one who leaves, in a view that looks from further away then.
  readonly goodbye?: Point;
};

export type Guide = {
  readonly right: number;
  readonly bottom: number;
  readonly maxWidth: number;
  // `right` while they pay, where that is another one.
  readonly paying?: number;
};

// Where things are while change is given, in a view that draws the note and the open hand itself and
// looks from another place then.
export type ChangeLayout = {
  readonly bubble: Bubble;
  readonly hint: {
    readonly right: number;
    readonly top: number | undefined;
    readonly bottom: number | undefined;
    readonly maxWidth: number;
  };
  readonly guide: Guide;
  // PaidAmount, beside the note on the counter.
  readonly amount: Point;
  // The middle of the open hand, where the change goes.
  readonly hand: Point;
};

// Two queues in a view that is not flat, where the page has what belongs to their people. By queue:
// the left one, then the right one.
export type SidesLayout = {
  readonly picks: readonly [Rect, Rect];
  // The middle and the top of each patience bar during the choice, and of the one beside an order.
  readonly bars: readonly [Point, Point];
  readonly other: Point;
  // The top left corner of "Maaf", over the one who waits beside an order.
  readonly sorry: Point & {
    readonly width: number;
    // Its tail, from its left.
    readonly tail: number;
  };
  // Where the guide's hand points: halfway between the two.
  readonly hand: Point;
};

// Where the middle of the tip of the guide's tap hand goes.
export type Tips = {
  readonly items: ReadonlyArray<Point>;
  readonly answer: Point;
  readonly ok: Point;
  // Only where the canvas does not draw the hand on the money.
  readonly money?: Point;
};

// What a tap on the canvas can hit, as hit() takes it: the items in their order, and the money.
const target = ({ x, y, width, height }: Rect): Sprite => ({
  tile: { box: [0, 0, width, height], pivot: [0, 0], paths: [] },
  x,
  y,
});

// A world with an order of its own has its items in the DOM.
export const targetsOf = (layout: Layout, { order }: { readonly order?: object | undefined }) => ({
  items: order ? [] : layout.items.map(target),
  money: target(layout.money),
});

// The sizes of one item on the counter, tighter for more than three.
function rowOf(many: boolean, wide: boolean) {
  if (many) {
    return wide
      ? { itemWidth: 86, gap: 8, itemsLeft: 12 }
      : { itemWidth: 56, gap: 2, itemsLeft: 3 };
  }
  return wide ? { itemWidth: 96, gap: 28, itemsLeft: 30 } : { itemWidth: 86, gap: 6, itemsLeft: 4 };
}

// `width` and `height` are of the whole screen in CSS pixels, `count` is the items on the counter,
// `waiting` the people behind the customer at the station, `cake` whether a wedding cake stands there.
export function layoutFor(width: number, height: number, count: number, waiting = 2, cake = false) {
  const { wide, base, scale, view, lift: counter } = screenFor(width, height);
  const scene = view.width - PANEL_WIDTH;
  // Spare height goes to the sky, and `counter` of it to the counter.
  const spare = view.height - base.height;
  // Measured up from the bottom of the screen.
  const up = (from: number) => view.height - from;

  // "Screen height minus 204" holds only for screens up to 390 high (rules: Tablet). Rounded, so
  // that a phone's scale leaves no fraction behind.
  const front = (Math.min(Math.round(view.height), 390) - 204) * 0.8;
  const phoneFront = (base.height - 204) * 0.8;
  const taller = (front - phoneFront) * 1.25;
  // A larger customer stands around the same middle.
  const middle = (wide ? 66 : 48) + phoneFront / 2;
  const left = middle - front / 2;
  const feet = { x: middle, y: up(146 + counter) };
  // Bubbles and the money pile end where they do on the phone, so words wrap the same and Oyen
  // stays clear. The edge of a larger customer goes under them.
  const phoneRight = middle + phoneFront / 2;
  // The middle of the note they hold out.
  const pay = { x: left + (front * 151) / 160, y: up(146 + counter - (46 * front) / 160) };

  // The middles of those who wait, the next one first, and where one comes in from or goes home
  // to. A crowd closes up, and the bubble goes higher on a wide phone (rules: Layout). So does it
  // over a cake, which leaves room for only one on a small phone.
  const waiter = front * QUEUE_SIZE;
  const behind = cake && !wide ? 1 : waiting;
  let apart = waiter - 4;
  if (behind > 2) {
    apart = wide ? 66 : 43;
  }
  const wideBubble = cake || behind > 2 ? 56 : 100;
  const queue = Array.from(
    { length: behind },
    (_, i) => scene - waiter / 2 + 2 - (behind - 1 - i) * apart,
  );
  const offstage = scene + waiter;
  // PatienceBar, in front of the customer at the edge of the counter.
  const meterWidth = wide ? 90 : 72;
  const meter = { x: feet.x - meterWidth / 2, y: up(137 + counter + 26) };

  const many = count > 3;
  const small = many && !wide;
  const { itemWidth, gap, itemsLeft } = rowOf(many, wide);
  const artWidth = small ? 56 : 78;
  const itemHeight = Math.round((artWidth * 80) / 78) + 48;
  const items = Array.from({ length: count }, (_, i): Rect => ({
    x: itemsLeft + i * (itemWidth + gap),
    y: up(5 + itemHeight),
    width: itemWidth,
    height: itemHeight,
  }));

  const oyenWidth = small ? 108 : 118;
  const oyen = { x: scene - (wide ? 14 : 0) - oyenWidth, y: up(36 + oyenWidth), width: oyenWidth };
  const pile = { x: phoneRight + (wide ? 34 : 2), y: up(56 + 62) };
  // Nenek's bubble ends this far from the right edge of the scene.
  const hintRight = 8 + (wide ? 96 : 86);

  // Just below what it points at.
  const tips: Tips = {
    items: items.map((item): Point => ({ x: item.x + item.width / 2 + 14, y: item.y + 44 })),
    answer: { x: view.width - 47, y: 79 },
    // Right of the word on the key, so the palm may leave the screen.
    ok: { x: view.width - 20, y: view.height - 21 },
  };

  // Nenek's bubble while she guides: beside her face, and narrow on a small phone.
  const guide: Guide = {
    right: wide ? 111 : 99,
    bottom: (wide ? 232 : 208) + counter,
    maxWidth: wide ? 232 : 157,
  };

  const bubble: Bubble = {
    x: phoneRight - (wide ? 14 : 6),
    // Stays by the head when the screen or the customer is taller.
    y: (wide ? wideBubble : 62) + spare - counter - taller,
    maxWidth: wide ? 260 : scene - 5 - phoneRight - 9,
  };

  return {
    wide,
    scale,
    view,
    scene,
    counter,
    front,
    feet,
    pay,
    queue,
    offstage,
    meter,
    small,
    items,
    artWidth,
    // Under the art: the price tag and the gap above it.
    artBottom: up(51),
    money: { x: pay.x - 44, y: pay.y - 38, width: 88, height: 76 },
    bubble,
    // The middle of her feet. Her 100 x 130 box is 8 from the right edge, on every phone.
    nenek: { x: scene - 58, y: feet.y },
    // Her bubble. It grows down from the top on a small phone, and up beside her on a wide one.
    hint: {
      right: hintRight,
      top: wide ? undefined : 60 + spare - counter,
      bottom: wide ? 190 + counter : undefined,
      maxWidth: scene - hintRight - phoneRight - (wide ? 6 : 2),
    },
    guide,
    tips,
    oyen,
    // Its left edge and bottom, waiting in front of Oyen and then with the customer.
    bag: {
      waiting: { x: oyen.x - 5, y: up(36 + (oyenWidth * 2) / 118) },
      given: { x: left - 14, y: up(wide ? 62 : 70) },
    },
    pile,
    // PaidAmount, beside the 74 wide pile.
    amount: { x: pile.x + 88, y: up(56 + 54) },
    // Absent: ChangeView draws the note and the hand.
    change: undefined as ChangeLayout | undefined,
    // Absent: the two are where the flat screen has them.
    sides: undefined as SidesLayout | undefined,
    // Where the name of a new customer ends, from the right and the bottom of the scene. Absent: over
    // their bubble.
    name: undefined as { readonly right: number; readonly bottom: number } | undefined,
    // Nenek's left side, eyes and top in the profit report, which only 3D has.
    report: undefined as
      | { readonly left: number; readonly eyes: number; readonly top: number }
      | undefined,
  };
}
