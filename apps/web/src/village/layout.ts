// The HTML of a shift in the village. It is the 2D layout, with the places that belong to things of
// the scene found by looking at the model through the camera that rests at that moment.
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import type { Look3Model } from "@laris/renderer/look3/model";
import { present } from "../present";
import { SMALLEST } from "../shift/layout";
import type { Layout, Point, Rect } from "../shift/layout";
import { camerasOf } from "./figures";
import type { Spot } from "./figures";
import { BAG_WAITS, COUNTER, HELPING, slotsFor, STATION, TRAY } from "./places";

// A price tag with its edge.
const TAG = 44;
// PatienceBar.
const METER = { wide: 90, small: 72, height: 24 };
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

export function villageLayout(base: Layout, model: Look3Model): Layout {
  const { scene: width, view, wide, scale } = base;
  const { height } = view;
  const size = { width, height };
  const through = (camera: Camera) => {
    const matrix = viewProjection(camera, size);
    return ([x, y]: Spot, up: number, right = 0): Point =>
      project(matrix, [x + right, up, -y], size);
  };
  const cameras = camerasOf(model);
  const count = through(cameras.count);
  const far = through(cameras.wide);

  const slots = base.items.map((_, i) => present(slotsFor(base.items.length)[i], "a tray"));
  const middles = slots.map((slot) => count(slot, TRAY).x);
  const apart = middles.slice(1).map((x, i) => x - (middles[i] ?? 0) - 2);
  const itemWidth = Math.min(present(base.items[0], "an item").width, ...apart);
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

  const [x, y] = STATION.at;
  const [right, up, front] = HELD_OUT;
  const note = count([x + right, y - front], up);
  const bubbleX = count(STATION.at, EYES, HEAD).x + TAIL;
  const goodbye = far(STATION.at, EYES, HEAD);
  const waist = count(STATION.at, WAIST);
  const meterWidth = wide ? METER.wide : METER.small;
  // Nenek's bubble ends beside her face, its tail outside it.
  const nenek = count(present(HELPING.at(-1), "a spot"), 1, -0.27);
  const hintRight = width - nenek.x + TAIL;
  const money = far(BAG_WAITS, COUNTER);
  const low = wide && items.length < 4;
  // As low as the goods allow.
  const overGoods = height - present(items[0], "an item").y + 4;
  // Between the customer's head and hers.
  const between = width - hintRight - bubbleX + TAIL;

  return {
    ...base,
    // The trays of a small phone are 56 apart.
    small: !wide,
    items,
    money: { x: note.x - 44, y: note.y - 38, width: 88, height: 76 },
    bubble: {
      x: bubbleX,
      // Beside the eyes, and under the pills of the top bar.
      y: Math.max(58, count(STATION.at, EYES).y - 62),
      maxWidth: Math.min(260, width - bubbleX - 5),
      // Over their shoulder, so that it leaves Tala free.
      goodbye: { x: goodbye.x + TAIL, y: goodbye.y - 78 },
    },
    meter: { x: Math.max(4, waist.x - meterWidth / 2), y: waist.y - METER.height / 2 },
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
          bottom: height - count(STATION.at, FOREHEAD).y,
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
}
