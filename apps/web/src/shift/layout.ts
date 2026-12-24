// Every position of the shift screen, in design units (CSS pixels on the approved phone).
// The arithmetic is the mockup's: ShiftScreen in design/bundle.js.

export const PANEL_WIDTH = 232;
// The smallest thing a player taps, in CSS pixels (rules: Layout).
export const SMALLEST = 48;

// Waiting customers are this much of the served one (rules: Layout).
export const QUEUE_SIZE = 0.68;

const NARROW = { width: 640, height: 360 };
const WIDE = { width: 844, height: 390 };

export type Point = { readonly x: number; readonly y: number };
export type Rect = Point & { readonly width: number; readonly height: number };

export type Layout = ReturnType<typeof layoutFor>;

// `width` and `height` are of the whole screen in CSS pixels, `count` is the items on the counter.
export function layoutFor(width: number, height: number, count: number) {
  const fit = (base: typeof NARROW) => Math.min(width / base.width, height / base.height);
  // Wide when the narrow layout would get a scene more than 505px wide (rules: Layout).
  const wide = width / fit(NARROW) - PANEL_WIDTH > 505;
  const base = wide ? WIDE : NARROW;
  const scale = fit(base);
  const view = { width: width / scale, height: height / scale };
  const scene = view.width - PANEL_WIDTH;
  // Spare height goes to the sky, and up to 20 of it to the counter (rules: Tablet).
  const spare = view.height - base.height;
  const counter = Math.min(20, spare);
  // Measured up from the bottom of the screen.
  const up = (from: number) => view.height - from;

  // The customer keeps the size of the approved phone.
  const tall = base.height - 204;
  const front = tall * 0.8;
  const left = wide ? 66 : 48;
  const feet = { x: left + front / 2, y: up(146 + counter) };
  // The middle of the note they hold out.
  const pay = { x: left + (front * 151) / 160, y: up(146 + counter - (46 * front) / 160) };

  // The middles of the two who wait, and where one comes in from or goes home to.
  const waiting = front * QUEUE_SIZE;
  const queue = [scene - waiting * 1.5 + 6, scene - waiting / 2 + 2] as const;
  const offstage = scene + waiting;
  // PatienceBar, in front of the customer at the edge of the counter.
  const meterWidth = wide ? 90 : 72;
  const meter = { x: feet.x - meterWidth / 2, y: up(137 + counter + 26) };

  const many = count > 3;
  const small = many && !wide;
  const itemWidth = many ? (wide ? 86 : 56) : wide ? 96 : 86;
  const gap = many ? (wide ? 8 : 2) : wide ? 28 : 6;
  const itemsLeft = many ? (wide ? 12 : 3) : wide ? 30 : 4;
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
  const pile = { x: left + front + (wide ? 34 : 2), y: up(56 + 62) };
  // Nenek's bubble ends this far from the right edge of the scene.
  const hintRight = 8 + (wide ? 96 : 86);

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
    bubble: {
      x: left + front - (wide ? 14 : 6),
      // Stays by the head when the screen is taller.
      y: (wide ? 100 : 62) + spare - counter,
      maxWidth: wide ? 260 : scene - 5 - left - front - 9,
    },
    // The middle of her feet. Her 100 x 130 box is 8 from the right edge, on every phone.
    nenek: { x: scene - 58, y: feet.y },
    // Her bubble. It grows down from the top on a small phone, and up beside her on a wide one.
    hint: {
      right: hintRight,
      top: wide ? undefined : 60 + spare - counter,
      bottom: wide ? 190 + counter : undefined,
      maxWidth: scene - hintRight - left - front - (wide ? 6 : 2),
    },
    oyen,
    // Its left edge and bottom, waiting in front of Oyen and then with the customer.
    bag: {
      waiting: { x: oyen.x - 5, y: up(36 + (oyenWidth * 2) / 118) },
      given: { x: left - 14, y: up(wide ? 62 : 70) },
    },
    pile,
    // PaidAmount, beside the 74 wide pile.
    amount: { x: pile.x + 88, y: up(56 + 54) },
  };
}
