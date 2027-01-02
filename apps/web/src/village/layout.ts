// The HTML of a shift in the village. It is the layout of ../shift/layout.ts, with the places that
// belong to things of the scene found by looking at the model through the camera that rests at that moment.
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import type { Look3Model } from "@laris/renderer/look3/model";
import { present } from "../present";
import { SMALLEST } from "../shift/layout";
import type { Layout, Point, Rect } from "../shift/layout";
import { viewsOf } from "./camera";
import { camerasOf } from "./figures";
import type { Spot } from "./figures";
import { COUNTER, slotsFor, TRAY } from "./places";
import type { Place } from "./places";

// A price tag with its edge.
const TAG = 44;
// PatienceBar.
const METER = { wide: 90, small: 72, height: 24 };
// The height of a name sign, and from its end to the bar.
const NAME = 30;
const BESIDE_BAR = 2;
// The longest name. With less room than this between two bars, the sign goes under them.
const LONGEST_NAME = 120;
// In meters: the highest good on a tray, and the front edge of the counter.
const TALLEST = 0.33;
const EDGE = -0.33;
// Of a customer at the station: the right side and the eyes of the largest head, and the middle of
// the smallest body, under the chin.
const HEAD = 0.34;
const EYES = 1.13;
const FOREHEAD = 1.43;
const WAIST = 0.5;
// The middle of the note that is held out, from the feet.
const HELD_OUT: Vec3 = [0.51, 0.77, 0.11];
// From the edge of a bubble to the end of its tail.
const TAIL = 16;
// From the side of a bubble to the edge of the scene.
const MARGIN = 5;
// The middle of the open palm, from the feet of one at the station.
const OPEN_HAND: Vec3 = [0.47, 0.76, 0.09];
// From the middle of Nenek's face to its side.
const FACE = 0.22;
// The top of the largest head of a customer.
const CROWN = 1.43;
// Under this a bubble breaks words, so it goes over the heads.
const NARROW = 140;
const WORDS = 160;
// Two rows of words.
const ROWS = 63;
// The top of Nenek's hair.
const HAIR_TOP = 1.52;
// Over Nenek's glasses.
const BROW = 1.24;
// The top of a customer's face, under their hair and hat.
const FACE_TOP = 1.39;
// Under the sign of a shop, two lines of a bubble reach this much further down, and so does the bar.
const LOWER_BAR = 12;
// From the lower edge of that sign to the bubble.
const UNDER_SIGN = 2;
// PatienceBar over the edge of a work table, and how far it reaches under the side of the largest
// head, where every chin is narrower.
const OVER_TABLE = 0;
const BESIDE_CHIN = 3;
// Nenek's longest line takes two rows in this, and her blocks fit beside the money. Under the top
// bar the blocks end here.
const GUIDE = 270;
const LOWEST = 132;
// The same for her words with a drawing beside them.
const BESIDE = 340;
// Of one of two queues: half of what their button covers, the top of the highest hat, the chest
// that a bar lies on, and the note of one who gives up, in pixels: in one row, or in two
// on a wide phone, where the head behind them is as high as the note.
const BODY = 0.5;
const HAT = 1.7;
const CHEST = 0.55;
const SORRY = { width: 188, height: 48, tail: 94 };
const SORRY_WIDE = { width: 119, height: 64, tail: 70 };
// Half of Nenek's head with her hair, and the narrowest bubble beside the eyes over a work table.
const HAIR = 0.3;
const TIGHT = 120;

export function villageLayout(base: Layout, model: Look3Model, place: Place): Layout {
  const { station, helping, trays, bag } = place;
  const { scene: width, view, wide, scale } = base;
  const { height } = view;
  const size = { width, height };
  const through = (camera: Camera) => {
    const matrix = viewProjection(camera, size);
    return ([x, y]: Spot, up: number, right = 0): Point =>
      project(matrix, [x + right, up, -y], size);
  };
  const cameras = camerasOf(model);
  const views = viewsOf(model, place);
  const count = through(views.work);
  const far = through(cameras.wide);

  // A place without trays has its goods on the page, where the base layout has them.
  const slots = trays
    ? base.items.map((_, i) => present(slotsFor(base.items.length, trays)[i], "a tray"))
    : [];
  const middles = slots.map((slot) => count(slot, TRAY).x);
  const apart = middles.slice(1).map((x, i) => x - (middles[i] ?? 0) - 2);
  const itemWidth = Math.min(base.items[0]?.width ?? 0, ...apart);
  // The tags are on the front of the counter, and each button reaches up over its item.
  const bottom = Math.min(height - 2, count([0, EDGE], COUNTER).y + 2 + TAG);
  const items = slots.map((slot, i): Rect => {
    const top = Math.min(count(slot, TRAY + TALLEST).y, bottom - SMALLEST / scale);
    return {
      x: present(middles[i], "a tray") - itemWidth / 2,
      y: top,
      width: itemWidth,
      height: bottom - top,
    };
  });

  const [x, y] = station.at;
  const [right, up, front] = HELD_OUT;
  const note = count([x + right, y - front], up);
  const bubbleX = count(station.at, EYES, HEAD).x + TAIL;
  const goodbye = far(station.at, EYES, HEAD);
  const goodbyeX = goodbye.x + TAIL;
  const waist = count(station.at, WAIST);
  const meterWidth = wide ? METER.wide : METER.small;
  // Nenek's bubble ends beside her face, its tail outside it.
  const nenek = count(present(helping.at(-1), "a spot"), 1, -0.27);
  const hintRight = width - nenek.x + TAIL;
  const money = far(bag.waits, COUNTER);
  const low = wide && items.length < 4;
  // As low as the goods allow.
  const overGoods = height - (items[0] ?? present(base.items[0], "an item")).y + 4;
  const { table } = place;
  const tableEdge = table && count([station.at[0], table.y], table.up).y;
  // Over a work table the camera is close, so the bar lies beside their chin, over the front of
  // the counter.
  const meter =
    tableEdge === undefined
      ? { x: Math.max(4, waist.x - meterWidth / 2), y: waist.y - METER.height / 2 }
      : {
          x: count(station.at, EYES, HEAD).x - BESIDE_CHIN,
          y: tableEdge - METER.height - OVER_TABLE + (place.shopSign ? LOWER_BAR : 0),
        };
  // On the customer's chest, and level with the bar: over a bubble it reads as the name of whoever
  // stands behind that.
  const name = {
    right: width - meter.x + BESIDE_BAR,
    bottom: height - meter.y - METER.height - (NAME - METER.height) / 2,
  };
  // Between the customer's head and hers.
  const between = width - hintRight - bubbleX + TAIL;

  // Where the two of two queues are on the screen, seen from the counter.
  function sidesOf(): Layout["sides"] {
    if (!place.queues) {
      return undefined;
    }
    const { left, right, other } = place.queues.stands;
    const fronts = [left, right] as const;
    const [first, second] = [count(left.at, EYES).x, count(right.at, EYES).x];
    const middle = (first + second) / 2;
    const pick = ({ at }: typeof left, from: number, to: number): Rect => {
      const x = count(at, EYES).x;
      const half = count(at, EYES, BODY).x - x;
      const edge = Math.max(from, x - half);
      const top = count(at, HAT).y;
      return {
        x: edge,
        y: top,
        width: Math.min(to, x + half) - edge,
        height: Math.min(height, count(at, 0).y) - top,
      };
    };
    const [a, b] = fronts.map(({ at }) => count(at, CHEST));
    const head = count(other.at, HAT);
    const note = wide ? SORRY_WIDE : SORRY;
    const noteX = Math.max(4, head.x - note.tail);
    return {
      picks: [pick(left, 0, middle), pick(right, middle, width)],
      bars: [present(a, "a bar"), present(b, "a bar")],
      other: count(other.at, CHEST),
      sorry: {
        x: noteX,
        y: Math.max(50, head.y - note.height),
        width: note.width,
        tail: head.x - noteX,
      },
      hand: { x: middle, y: count(left.at, WAIST).y },
    };
  }

  // Under the sign of a shop: beside the face, on a small phone also over Nenek, and for one who
  // leaves under where the sign is from further away.
  function underSign(view: ReturnType<typeof through>) {
    const foot = place.shopSign?.foot;
    if (!foot) {
      return undefined;
    }
    // Its tail 4 from the side of the largest head, as `speaks` has it.
    const x = view(station.at, EYES, HEAD).x + TAIL - 4;
    const beside = view(present(helping.at(-1), "a spot"), EYES, -FACE).x;
    return {
      x,
      y: view(foot.at, foot.up).y + UNDER_SIGN,
      maxWidth: wide ? Math.max(TIGHT, beside - x) : width - x - MARGIN,
      goodbye: { x: goodbyeX, y: far(foot.at, foot.up).y + UNDER_SIGN },
    };
  }

  const forward = present(helping.at(-1), "a spot");

  const layout: Layout = {
    ...base,
    report: {
      left: count(forward, EYES, -FACE).x,
      eyes: count(forward, EYES).y,
      top: count(forward, HAIR_TOP).y,
    },
    // The trays of a small phone are 56 apart.
    small: !wide,
    items,
    money: { x: note.x - 44, y: note.y - 38, width: 88, height: 76 },
    bubble: {
      x: bubbleX,
      // Beside the eyes, and under the pills of the top bar.
      y: Math.max(58, count(station.at, EYES).y - 62),
      maxWidth: Math.min(260, width - bubbleX - MARGIN),
      // Over their shoulder, so that it leaves the child free.
      goodbye: { x: goodbyeX, y: goodbye.y - 78 },
    },
    meter,
    name,
    hint: {
      right: hintRight,
      // Right under the top bar on a small phone, and where five rows of blocks need all the room.
      top: low ? undefined : 52,
      bottom: low ? overGoods : undefined,
      // Over the customer's edge sooner than too narrow for the blocks.
      maxWidth: Math.max(150, between),
    },
    // On a small phone it is too narrow there, so it goes over the customer's forehead.
    guide: wide
      ? { right: hintRight, bottom: overGoods, maxWidth: between }
      : {
          right: hintRight,
          bottom: height - count(station.at, FOREHEAD).y,
          maxWidth: width - hintRight - 6,
        },
    tips: {
      ...base.tips,
      // On the lower half of the good.
      items: slots.map((slot) => {
        const good = count(slot, TRAY + TALLEST / 4);
        return { x: good.x + 14, y: good.y };
      }),
      money: { x: note.x + 6, y: note.y + 22 },
    },
    // On the front of the counter, under the money.
    amount: { x: money.x - 34, y: money.y + 10 },
  };

  const sides = sidesOf();
  const { change } = place;
  if (!change) {
    return { ...layout, sides };
  }

  // In a world with change, every bubble of the counter goes between the customer's head and
  // Nenek's.
  const gap = (view: ReturnType<typeof through>) => {
    const left = view(station.at, EYES, HEAD).x + 4;
    const beside = view(present(helping.at(-1), "a spot"), EYES, -FACE).x;
    // A work table has its camera close, where her hair shows past her face.
    const last = present(helping.at(-1), "a spot");
    const right = table
      ? Math.min(beside, view(place.nenek.at, EYES, -HAIR).x, view(last, EYES, -HAIR).x)
      : beside;
    return { left, right };
  };
  const drawer = through(present(views.drawer, "the drawer camera"));
  const [across, high, ahead] = OPEN_HAND;
  const lies = drawer(change.note, COUNTER);
  // The right side of the customer's head.
  const beside = drawer(station.at, EYES, HEAD);
  const counted = gap(count);
  const aside = width - gap(drawer).right;
  // Under the pills of the top bar.
  const highest = 58;
  // Beside the eyes, or over the helmet of one with little room beside them.
  const speaks = (view: ReturnType<typeof through>) => {
    const { left, right } = gap(view);
    const x = left - 8 + TAIL;
    const eyes = view(station.at, EYES);
    if (right - x >= (table ? TIGHT : NARROW)) {
      return { x, y: Math.max(highest, eyes.y - 72), maxWidth: right - x };
    }
    // Between the face of the third one who waits and Nenek's, and up from her forehead.
    const behind = view(present(place.queue[2], "a place in the queue").at, EYES, FACE).x + 2;
    const over = Math.min(view(place.nenek.at, BROW).y, view(station.at, CROWN).y) - 4;
    return {
      x: behind,
      y: over - ROWS,
      bottom: height - over,
      maxWidth: Math.min(WORDS, width - behind),
    };
  };
  // While the drawer is open all she says is wide, so it goes over the customer's head and part of
  // the queue, and under the pills of the top bar.
  const overHeads = {
    right: aside,
    top: undefined,
    // Over a work table her drawings have little room, so it ends just over their face.
    bottom: height - Math.max(LOWEST, drawer(station.at, table ? FACE_TOP : CROWN).y - 4),
    maxWidth: Math.min(GUIDE, width - aside - 6),
  };
  // Her drawing stands beside her words there, so a wide phone gives it more.
  const drawn = table ? { ...overHeads, maxWidth: Math.min(BESIDE, width - aside - 6) } : overHeads;

  return {
    ...layout,
    sides,
    name: {
      ...name,
      bottom:
        sides && meter.x - (sides.other.x + METER.small / 2) < LONGEST_NAME
          ? height - Math.max(meter.y, sides.other.y) - METER.height - NAME
          : name.bottom,
    },
    bubble: underSign(count) ?? { ...speaks(count), goodbye: layout.bubble.goodbye },
    // Beside her eyes, and four rows high under the top bar. Over a work table the camera rests where
    // the drawer is seen, and there is room only over the heads.
    hint: table
      ? drawn
      : {
          right: width - counted.right,
          top: undefined,
          bottom: height - count(present(helping.at(-1), "a spot"), EYES).y - 4,
          maxWidth: counted.right - counted.left,
        },
    guide: overHeads,
    change: {
      bubble: underSign(drawer) ?? speaks(drawer),
      hint: drawn,
      guide: overHeads,
      // PaidAmount, 74 wide, on the front of the counter under the note.
      amount: { x: Math.max(beside.x, lies.x - 37), y: lies.y + 12 },
      hand: drawer([x + across, y - ahead], high),
    },
  };
}
