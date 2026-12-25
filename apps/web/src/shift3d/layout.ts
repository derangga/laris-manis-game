// The HTML of the 3D shift. It is the 2D layout, with the places that belong to things of the
// scene found by looking at the model through the camera that rests at that moment.
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Model } from "@laris/renderer/3d/glb";
import { add } from "@laris/renderer/3d/math";
import type { Vec3 } from "@laris/renderer/3d/math";
import { present } from "../present";
import { SMALLEST } from "../shift/layout";
import type { Layout, Point, Rect } from "../shift/layout";
import { camerasOf } from "./camera";

export const nodeOf = ({ nodes }: Model, name: string) =>
  present(
    nodes.find((node) => node.name === name),
    name,
  );

// A price tag with its edge, and the room under it.
const TAG = 44;
const UNDER = 4;
// Of the goods, in meters: the highest one, and how far the foot of one comes forward.
const TALLEST = 0.4;
const FRONT = 0.14;
// PatienceBar.
const METER = { wide: 90, small: 72, height: 24 };

export function solidLayout(base: Layout, model: Model): Layout {
  const { scene: width, view, wide, scale } = base;
  const { height } = view;
  const size = { width, height };
  const cameras = camerasOf(model);
  const through = (camera: (typeof cameras)["work"]) => {
    const matrix = viewProjection(camera, size);
    return (place: string, offset: Vec3 = [0, 0, 0]): Point =>
      project(matrix, add(nodeOf(model, place).translation, offset), size);
  };
  const work = through(cameras.work);
  const pay = through(cameras.pay);
  const customer = through(cameras.customer);

  const count = base.items.length;
  const slots = Array.from({ length: count }, (_, i) => `Slot_${count}_${i + 1}`);
  const middles = slots.map((slot) => work(slot).x);
  const [usual] = base.items;
  // As wide as in 2D, where the slots leave room for it.
  const apart = middles.slice(1).map((x, i) => x - (middles[i] ?? 0) - 2);
  const itemWidth = Math.min(present(usual, "an item").width, ...apart);
  const smallest = SMALLEST / scale;
  const items = slots.map((slot): Rect => {
    // The tag stands under the foot of its item, and the button reaches up over the item.
    const bottom = Math.min(height - 2, work(slot, [0, 0, FRONT]).y + UNDER + TAG);
    const top = Math.min(work(slot, [0, TALLEST, 0]).y, bottom - smallest);
    return { x: work(slot).x - itemWidth / 2, y: top, width: itemWidth, height: bottom - top };
  });

  const note = pay("Place_Note");
  // Where the bubble of the one at the station starts. They stand a little higher and wider on the
  // screen as they pay, and the bubble clears both.
  const head: Vec3 = [0.38, 1.68, 0.1];
  const headRight = Math.max(work("Place_Station", head).x, pay("Place_Station", head).x);
  const eyes = work("Place_Station", [0, 1.81, 0.34]).y;
  const bubbleX = headRight + 10;
  // Nenek's bubble ends beside her face, its tail outside it.
  const hintRight = width - work("Place_Nenek", [-0.34, 1.68, 0]).x + 12;
  const hintBottom = height - work("Place_Nenek", [0, 1.5, 0]).y - 12;
  // Over the customer's edge sooner than too narrow for the blocks.
  const hintWidth = Math.max(150, width - hintRight - headRight);
  // Her bubble while they pay, when she stands further right on the screen.
  const paidRight = width - pay("Place_Nenek", [-0.34, 1.68, 0]).x + 12;
  // At the back edge of the counter, in front of the one at the station.
  const station = nodeOf(model, "Place_Station").translation;
  const counter = work("Place_Station", [0, 1, -0.6 - station[2]]);
  const meterWidth = wide ? METER.wide : METER.small;
  const pile = pay("Place_Pile", [0.22, 0, 0]);
  // The amount is read longest in the goodbye, which the customer camera watches.
  const paid = customer("Place_Pile", [0.22, 0, 0]);

  return {
    ...base,
    items,
    money: { x: note.x - 44, y: note.y - 38, width: 88, height: 76 },
    bubble: {
      x: bubbleX,
      // Above the heads of those who wait, and under the pills of the top bar.
      y: Math.max(58, eyes - 62),
      maxWidth: Math.min(260, width - bubbleX - 5),
    },
    meter: { x: counter.x - meterWidth / 2, y: counter.y - METER.height },
    hint: {
      right: hintRight,
      top: base.hint.top,
      bottom: wide ? hintBottom : undefined,
      maxWidth: hintWidth,
    },
    guide: { right: hintRight, bottom: hintBottom, maxWidth: hintWidth, paying: paidRight },
    tips: {
      ...base.tips,
      items: items.map((item, i) => ({
        x: item.x + item.width / 2 + 14,
        y: work(present(slots[i], "a slot"), [0, 0.12, FRONT]).y,
      })),
      money: { x: note.x + 6, y: note.y + 4 },
    },
    pile,
    amount: { x: paid.x + 10, y: paid.y - 36 },
  };
}
