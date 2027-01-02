// World 3: the bakery is a room with a work table, and its goods are on the page. What it shares
// with the market is tested beside the market.
import { describe, expect, test } from "bun:test";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import { OFFSETS, STRIDE } from "@laris/renderer/look3/model";
import { bend, pointOn, stanceAt } from "@laris/renderer/look3/moves";
import { layoutFor } from "../shift/layout";
import { isStocked } from "../shift/moments";
import { holds } from "../world/bread/packing";
import { backdropThings } from "./backdrop";
import { BAKERY } from "./bakery-place";
import { cameraAt, viewsOf } from "./camera";
import { partOf, standAt } from "./figures";
import type { Spot } from "./figures";
import { villageLayout } from "./layout";
import { apartBoxes, bubbleSize, faceOf, standing } from "./measure";
import { behind, crossed, readChain } from "./models";
import { played } from "./played";
import { createThings } from "./things";

const model = await readChain("village", "market-people", "bakery-people", "bakery");
const CHILDREN = await behind(model);
const views = viewsOf(model, BAKERY);
const STAGE_IDS: ReadonlyArray<StageId> = ["3-1", "3-2", "3-3", "3-4"];
const CUSTOMERS = Object.values(BAKERY.looks);
const bone = (name: string) => model.bones.findIndex((one) => one.name === name);

describe.each(
  crossed(CHILDREN, [
    [640, 360],
    [844, 390],
    [1024, 768],
  ]),
)("the bakery behind %s at %i x %i", (child, screenWidth, screenHeight, model) => {
  const layout = villageLayout(layoutFor(screenWidth, screenHeight, 2, 3), model, BAKERY);
  const size = { width: layout.scene, height: layout.view.height };
  const through = (camera: Camera) => {
    const matrix = viewProjection(camera, size);
    return (point: Vec3) => project(matrix, point, size);
  };
  const view = through(views.work);
  // Where the box of ten starts (bread.css: 91 up and 56 high).
  const boxTop = size.height - 147;
  const change = layout.change!;

  const faceAt = (name: string, at: Spot, turn: number) => faceOf(model, view, name, at, turn);
  const counter = CUSTOMERS.map((name) => faceAt(name, BAKERY.station.at, BAKERY.station.turn));
  const tala = faceAt(child, BAKERY.tala.at, BAKERY.tala.turn);
  // Her hair is wider than her face: every corner of her head counts across, from the forehead down.
  const nenekAt = (at: Spot, turn: number) => {
    const { part, scale } = model.people.get("Nenek")!;
    const rows = bend(model, stanceAt(model, "Idle", 0), standAt(at, turn, scale));
    const data = new DataView(model.vertices);
    const xs = [...new Set(model.indices.subarray(part.first, part.first + part.count))].flatMap(
      (corner) => {
        const start = corner * STRIDE;
        const weights = [0, 1, 2, 3].map((i) => data.getUint8(start + OFFSETS.weights + i));
        const most = weights.indexOf(Math.max(...weights));
        const own = data.getUint8(start + OFFSETS.bones + most);
        const [x, y, z] = [0, 4, 8].map((axis) => data.getFloat32(start + axis, true));
        return own === bone("head") ? [view(pointOn(rows, own, [x!, y!, z!])).x] : [];
      },
    );
    return { ...faceAt("Nenek", at, turn), left: Math.min(...xs), right: Math.max(...xs) };
  };
  const nenek = nenekAt(BAKERY.nenek.at, BAKERY.nenek.turn);
  const helping = nenekAt(BAKERY.helping.at(-1)!, 0);

  test("one camera rests while the table is used, and the counter stays over the box", () => {
    expect(views.pay).toBe(views.work);
    expect(views.drawer).toBe(views.work);
    expect(views.customer).not.toBe(views.work);
    const edge = view([BAKERY.station.at[0], BAKERY.table!.up, -BAKERY.table!.y]).y;
    expect(edge).toBeLessThanOrEqual(boxTop);
    expect(layout.meter.y + 24).toBeLessThanOrEqual(edge);
    expect(layout.items).toEqual([]);
  });

  test("no bubble, bar or amount covers a face, the held note or the open hand", () => {
    const spot = (at: typeof layout.bubble, letters: number) => {
      const { width, height } = bubbleSize(letters, at.maxWidth);
      const bottom = at.bottom === undefined ? at.y + height : size.height - at.bottom;
      return { left: at.x, right: at.x + width, top: bottom - height, bottom };
    };
    const help = (
      hint: Pick<typeof layout.hint, "right" | "bottom" | "maxWidth">,
      width: number,
      height: number,
    ) => {
      const right = size.width - hint.right;
      const bottom = size.height - hint.bottom!;
      return { left: right - width, right, top: bottom - height, bottom };
    };
    const hint = bubbleSize(34, change.hint.maxWidth);
    const guide = bubbleSize(47, change.guide.maxWidth);
    const hand = { left: change.hand.x - 8, right: change.hand.x + 8 };
    const { money } = layout;
    const boxes = {
      // "Asyik! 24 sus, dong!" and "Pakai uang di laci, ya."
      bubble: spot(layout.bubble, 24),
      given: spot(change.bubble, 23),
      hint: help(change.hint, hint.width, hint.height),
      guide: help(change.guide, guide.width, guide.height),
      // Her blocks beside her words.
      blocks: help(change.hint, Math.min(250, change.hint.maxWidth), 80),
      meter: {
        left: layout.meter.x,
        right: layout.meter.x + (layout.wide ? 90 : 72),
        top: layout.meter.y,
        bottom: layout.meter.y + 24,
      },
      amount: {
        left: change.amount.x,
        right: change.amount.x + 74,
        top: change.amount.y,
        bottom: change.amount.y + 54,
      },
    };
    const note = {
      left: money.x + 22,
      right: money.x + money.width - 22,
      top: money.y + 19,
      bottom: money.y + money.height - 19,
    };
    for (const [name, box] of Object.entries(boxes)) {
      expect(box.left, name).toBeGreaterThanOrEqual(0);
      expect(box.right, name).toBeLessThanOrEqual(size.width);
      expect(box.top, name).toBeGreaterThan(48);
      // She leaves her home while she helps, and a customer's words are over either place.
      const nenekSays = ["hint", "guide", "blocks"].includes(name);
      const hers = nenekSays ? [helping] : [nenek, helping];
      for (const [i, face] of [...counter, tala, ...hers].entries()) {
        if (!(nenekSays && i === counter.length + 1)) {
          // The bar may touch a chin from below.
          const chin = name === "meter" ? 4 : 0;
          expect(apartBoxes(box, { ...face, bottom: face.bottom - chin }), `${name} ${i}`).toBe(
            true,
          );
        }
      }
      // The amount shows once the money lies, and patience does not run while they pay.
      if (name === "meter" || name === "amount") {
        continue;
      }
      expect(apartBoxes(box, note), `${name} on the note`).toBe(true);
      expect(
        apartBoxes(box, { ...hand, top: change.hand.y - 8, bottom: change.hand.y + 8 }),
        `${name} on the open hand`,
      ).toBe(true);
    }
    // A customer's words also leave the faces of those who wait.
    for (const { at, turn } of BAKERY.queue) {
      for (const name of CUSTOMERS) {
        expect(apartBoxes(boxes.bubble, faceAt(name, at, turn)), `the bubble on ${name}`).toBe(
          true,
        );
      }
    }
  });
});

const layout = layoutFor(844, 390, 2, 3);
const shifts = (stage: StageId, frame: number) => [
  played(frame, stage),
  played(frame, stage, 1),
  // Nobody serves them after a while: they give up while they pack or count.
  played(frame, stage, 0, 9000),
  played(frame, stage, 0, (STAGES[stage] as Stage).patience),
];

test.each(STAGE_IDS)("in %s nobody jumps or walks into another or the counter", (stage) => {
  const things = createThings(model, stage, BAKERY, holds);
  let gaveUp = 0;
  for (const shift of shifts(stage, 40)) {
    let before = new Map<string, { x: number; y: number }>();
    for (const { shift: now_, moments, now } of shift) {
      gaveUp += Number(now_.customer.phase === "gaveUp");
      const all = standing(model, things(layout, now_, moments, now, false));
      for (const [i, one] of all.entries()) {
        const was = before.get(one.name);
        if (was) {
          expect(
            Math.hypot(one.x - was.x, one.y - was.y) / 0.04,
            `${one.name} at ${now}`,
          ).toBeLessThan(7.5);
        }
        const own = one.name === "Tala" || one.name === "Nenek";
        // The counter is right of the station and behind the way out.
        expect(!own && one.x > -1.3 && one.y > -0.45, `${one.name} in the counter at ${now}`).toBe(
          false,
        );
        for (const other of all.slice(i + 1)) {
          if (!(own && (other.name === "Tala" || other.name === "Nenek"))) {
            expect(
              Math.hypot(one.x - other.x, one.y - other.y),
              `${one.name} and ${other.name} at ${now}`,
            ).toBeGreaterThan(0.55);
          }
        }
      }
      before = new Map(all.map((one) => [one.name, one]));
    }
  }
  expect(gaveUp).toBeGreaterThan(0);
});

test.each(STAGE_IDS)(
  "%s draws the boxes, the bag, the notes and the cake, and no tray",
  (stage) => {
    const things = createThings(model, stage, BAKERY, holds);
    const part = (name: string) => partOf(model, name);
    let boxed = 0;
    let paid = 0;
    for (const { shift, moments, now } of played(100, stage)) {
      const drawn = things(layout, shift, moments, now, false).map((one) => one.part);
      const count = (name: string) => drawn.filter((one) => one === part(name)).length;
      expect(count("Tray")).toBe(0);
      const { customer, served } = shift;
      boxed += count("Kotak");
      if (customer.phase === "change" && moments.stepOf!(shift, moments, now) === "take") {
        expect(count(`Uang${customer.payment}`)).toBeGreaterThan(0);
        paid++;
      }
      const tiers = stage === "3-4" ? Math.min(3, served) : 0;
      expect(count("Cake_1") + count("Cake_2") + count("Cake_3")).toBe(tiers);
      expect(count("Cake_Top")).toBe(Number(tiers === 3));
      expect(count("Flowers")).toBe(Number(stage === "3-4"));
    }
    expect(paid).toBeGreaterThan(0);
    expect(boxed > 0).toBe(stage === "3-3" || stage === "3-4");
  },
);

test.each(STAGE_IDS)("a pause holds %s, and reduced motion slides nothing", (stage) => {
  const things = createThings(model, stage, BAKERY, holds);
  let i = 0;
  for (const { shift, moments, now } of played(50, stage)) {
    if (i++ % 40 !== 0) {
      continue;
    }
    expect(things(layout, shift, moments, now, false)).toEqual(
      things(layout, shift, moments, now, false),
    );
    expect(Object.values(views)).toContain(cameraAt(views, shift, moments, now, true));
    if (shift.customer.phase === "packing" && isStocked(moments, now)) {
      expect(cameraAt(views, shift, moments, now, false)).toBe(views.work);
    }
    const still = things(layout, shift, moments, now, true);
    expect(still.every(({ mood }) => mood !== "blink")).toBe(true);
  }
  expect(i).toBeGreaterThan(400);
});

test("behind a result the cake is as far as it got, and the blind comes down with the evening", () => {
  const behind = (backdrop: "cheer" | "closing", stage: StageId, served: number, at = 0) => {
    const drawn = backdropThings(model, backdrop, at, false, { place: BAKERY, stage, served });
    return (name: string) => drawn.find(({ part }) => part === partOf(model, name));
  };
  expect(behind("cheer", "3-4", 2)("Cake_2")).toBeDefined();
  expect(behind("cheer", "3-4", 2)("Cake_3")).toBeUndefined();
  expect(behind("cheer", "3-1", 2)("Flowers")).toBeUndefined();
  expect(behind("cheer", "3-4", 3)("Blind")).toBeUndefined();
  const height = (at: number) => behind("closing", "3-1", 0, at)("Blind")!.rows[7]!;
  expect(height(0)).toBeGreaterThan(height(2));
  expect(height(10)).toBe(0);
});
