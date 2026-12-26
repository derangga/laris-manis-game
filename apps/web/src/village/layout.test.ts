import { describe, expect, test } from "bun:test";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import { hit } from "@laris/renderer/hit";
import { OFFSETS, readLook3, STRIDE } from "@laris/renderer/look3/model";
import { bend, pointOn, stanceAt } from "@laris/renderer/look3/moves";
import { layoutFor, SMALLEST, targetsOf } from "../shift/layout";
import { camerasOf, noteIn, partOf, standAt, turnWrist } from "./figures";
import { villageLayout } from "./layout";
import { HELPING, slotsFor, STATION, TRAY, WARUNG } from "./places";

const model = readLook3(
  await Bun.file(new URL("../world/village.glb", import.meta.url)).arrayBuffer(),
);
const view = new DataView(model.vertices);
const cameras = camerasOf(model);
const GOODS = { Egg: 1.25, Noodles: 1.28, Soap: 1.12, SoySauce: 1 };
// PriceTag, with its edge.
const TAG = { wide: 70, small: 54, height: 44 };
const CUSTOMERS = ["Ibu", "Kid", "Bapak"];

const placesOf = (name: string) => {
  const { first, count } = partOf(model, name);
  return [...new Set(model.indices.subarray(first, first + count))].map((vertex): Vec3 => {
    const at = vertex * STRIDE + OFFSETS.position;
    return [
      view.getFloat32(at, true),
      view.getFloat32(at + 4, true),
      view.getFloat32(at + 8, true),
    ];
  });
};
// A customer at the station who holds out the money.
const paying = (name: string) => {
  const stance = stanceAt(model, "Pay", 20);
  turnWrist(model, stance, 1);
  return bend(model, stance, standAt(STATION.at, STATION.turn, model.people.get(name)!.scale));
};
const onBone = (name: string, bone: string, up = 0) => {
  const index = model.bones.findIndex((one) => one.name === bone);
  const [x, y, z] = model.bones[index]!.head;
  return pointOn(paying(name), index, [x, y + up, z]);
};

describe.each([
  [640, 360, 2],
  [844, 390, 2],
  [1024, 768, 2],
  [640, 360, 3],
  [844, 390, 3],
  [1024, 768, 3],
  [640, 360, 5],
  [844, 390, 5],
  [1024, 768, 5],
])("%i x %i with %i items", (screenWidth, screenHeight, items) => {
  const base = layoutFor(screenWidth, screenHeight, items);
  const layout = villageLayout(base, model, WARUNG);
  const size = { width: layout.scene, height: layout.view.height };
  const through = (camera: Camera) => {
    const matrix = viewProjection(camera, size);
    return (point: Vec3) => project(matrix, point, size);
  };
  const count = through(cameras.count);
  const smallest = SMALLEST / layout.scale;

  // The good on each tray, as it lands on the screen.
  const goods = slotsFor(items)
    .slice(0, items)
    .flatMap(([x, y], tray) =>
      Object.entries(GOODS).map(([name, size3]) => ({
        name,
        tray,
        points: placesOf(name).map(([px, py, pz]) =>
          count([x + px * size3, TRAY + py * size3, -y + pz * size3]),
        ),
      })),
    );

  test("every item is easy to tap, and a tap on it finds it", () => {
    const { items: targets } = targetsOf(layout, {});
    for (const [i, box] of layout.items.entries()) {
      expect(box.width).toBeGreaterThanOrEqual(smallest);
      expect(box.height).toBeGreaterThanOrEqual(smallest);
      expect(box.x + box.width).toBeLessThanOrEqual(layout.items[i + 1]?.x ?? size.width);
      expect(box.y + box.height).toBeLessThanOrEqual(size.height);
    }
    for (const { name, tray, points } of goods) {
      const xs = points.map(({ x }) => x);
      const ys = points.map(({ y }) => y);
      const x = (Math.min(...xs) + Math.max(...xs)) / 2;
      // Its foot, its middle and just under its top.
      for (const part of [0.05, 0.5, 0.95]) {
        const y = Math.min(...ys) + (Math.max(...ys) - Math.min(...ys)) * part;
        expect(hit(targets, x, y, smallest), `${name} on tray ${tray}`).toBe(tray);
      }
    }
    // Over the awning there is nothing to tap.
    expect(hit(targets, size.width / 2, 20, smallest)).toBe(-1);
  });

  test("no tag covers an item or another tag", () => {
    const wide = layout.small ? TAG.small : TAG.wide;
    const tags = layout.items.map(({ x, y, width, height }) => ({
      left: x + width / 2 - wide / 2,
      right: x + width / 2 + wide / 2,
      top: y + height - TAG.height,
    }));
    for (const [i, tag] of tags.entries()) {
      expect(tag.right).toBeLessThanOrEqual(tags[i + 1]?.left ?? size.width);
      for (const { name, tray, points } of goods) {
        const covered = points.filter(({ x, y }) => x > tag.left && x < tag.right && y > tag.top);
        expect(covered, `${name} on tray ${tray}`).toEqual([]);
      }
    }
  });

  test("a tap on the money of every customer takes it", () => {
    const { money } = targetsOf(layout, {});
    for (const name of CUSTOMERS) {
      const { x, y } = count(noteIn(model, paying(name)).at);
      expect(hit([money], x, y, smallest), name).toBe(0);
    }
  });

  test("nothing covers the face of the customer", () => {
    const { meter, bubble } = layout;
    for (const name of CUSTOMERS) {
      const chin = count(onBone(name, "head", 0.05));
      expect(meter.y, name).toBeGreaterThan(chin.y);
      // The eyes are in the middle of the face.
      const eyes = count(onBone(name, "head", 0.2));
      expect(bubble.x, name).toBeGreaterThan(eyes.x + (chin.y - eyes.y));
    }
  });

  // The guide of 1-1 has two items on the counter.
  test.if(items === 2)("the guide covers no face and no good, and its hand is on the good", () => {
    const { guide, tips, scene } = layout;
    const right = scene - guide.right;
    const left = right - guide.maxWidth;
    const bottom = layout.view.height - guide.bottom;
    const nenek = bend(
      ...([model, stanceAt(model, "Idle", 0)] as const),
      standAt(HELPING.at(-1)!, 0, model.people.get("Nenek")!.scale),
    );
    const head = model.bones.findIndex(({ name }) => name === "head");
    const [x, y, z] = model.bones[head]!.head;
    const face = (rows: Float32Array) => count(pointOn(rows, head, [x, y + 0.2, z]));
    const cheek = (rows: Float32Array) =>
      count(pointOn(rows, head, [x, y + 0.05, z])).y - face(rows).y;
    expect(right).toBeLessThan(face(nenek).x - cheek(nenek));
    for (const name of CUSTOMERS) {
      const body = paying(name);
      const beside = left > face(body).x + cheek(body);
      const above = bottom < face(body).y - cheek(body);
      expect(beside || above, name).toBe(true);
    }
    // The longest line needs three rows of 20 in 150, or two in 190. Under the pills of the top bar.
    expect(guide.maxWidth).toBeGreaterThan(150);
    const rows = guide.maxWidth > 190 ? 2 : 3;
    expect(bottom - rows * 20 - 23).toBeGreaterThan(48);
    for (const [tray, tip] of tips.items.slice(0, items).entries()) {
      const xs = goods.filter((good) => good.tray === tray).flatMap(({ points }) => points);
      expect(tip.x).toBeGreaterThan(Math.min(...xs.map((point) => point.x)));
      expect(tip.x).toBeLessThan(Math.max(...xs.map((point) => point.x)));
      expect(tip.y).toBeGreaterThan(Math.min(...xs.map((point) => point.y)));
      expect(tip.y).toBeLessThan(Math.max(...xs.map((point) => point.y)));
      expect(Math.min(...xs.map((point) => point.y))).toBeGreaterThan(bottom);
    }
  });

  test("everything is inside the scene, clear of the number panel", () => {
    const { scene, money, meter, bubble, amount, tips, hint } = layout;
    for (const [x, y] of [
      [money.x, money.y],
      [money.x + money.width, money.y + money.height],
      [meter.x, meter.y],
      [meter.x + (layout.wide ? 90 : 72), meter.y + 24],
      [bubble.x + bubble.maxWidth, bubble.y],
      [bubble.goodbye!.x, bubble.goodbye!.y],
      // "Terima kasih!" is 150 wide.
      [bubble.goodbye!.x + 150, bubble.goodbye!.y],
      // PaidAmount is at most 74 wide and 54 high.
      [amount.x, amount.y],
      [amount.x + 74, amount.y + 54],
      [tips.money!.x, tips.money!.y],
      [scene - hint.right - hint.maxWidth, hint.top ?? layout.view.height - hint.bottom!],
      [scene - hint.right, 60],
    ] as const) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(scene);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(layout.view.height);
    }
  });
});
