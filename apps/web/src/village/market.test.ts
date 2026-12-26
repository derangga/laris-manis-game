// World 2: the market has its own places, another camera while change is given, and a longer queue.
// What it shares with World 1 is tested beside World 1.
import { describe, expect, test } from "bun:test";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import { hit } from "@laris/renderer/hit";
import { OFFSETS, readLook3, STRIDE } from "@laris/renderer/look3/model";
import { bend, pointOn, stanceAt } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { layoutFor, SMALLEST, targetsOf } from "../shift/layout";
import { isStocked, WALK_MS } from "../shift/moments";
import { cameraAt, viewsOf } from "./camera";
import { OPEN_WRIST, partOf, standAt, turnWrist } from "./figures";
import type { Spot } from "./figures";
import { villageLayout } from "./layout";
import { MARKET } from "./market-place";
import { slotsFor, TRAY } from "./places";
import { played } from "./played";
import { createThings } from "./things";

const file = (name: string) => Bun.file(new URL(`../world/${name}`, import.meta.url)).arrayBuffer();
const model = readLook3(await file("market.glb"), readLook3(await file("village.glb")));
const data = new DataView(model.vertices);
const views = viewsOf(model, MARKET);
const drawerView = views.drawer!;

const STAGE_IDS: ReadonlyArray<StageId> = ["2-1", "2-2", "2-3", "2-4"];
const CUSTOMERS = Object.values(MARKET.looks);
const bone = (name: string) => model.bones.findIndex((one) => one.name === name);

const bodyAt = (name: string, at: Spot, turn: number, open = false) => {
  const stance = open
    ? stanceAt(model, "Pay", 20)
    : stanceAt(model, name === "Tala" ? "Counter" : "Idle", 0);
  if (open) {
    turnWrist(model, stance, 1, OPEN_WRIST);
  }
  return bend(model, stance, standAt(at, turn, model.people.get(name)!.scale));
};
const palmOf = (name: string) => {
  const rows = bodyAt(name, MARKET.station.at, MARKET.station.turn, true);
  const hand = model.bones[bone("hand.L")]!.head;
  const arm = model.bones[bone("forearm.L")]!.head;
  const [x, y, z] = hand.map((value, i) => value + (value - arm[i]!) * 0.45);
  return pointOn(rows, bone("hand.L"), [x!, y!, z!]);
};

type Box = { left: number; right: number; top: number; bottom: number };
const apartBoxes = (a: Box, b: Box) =>
  a.right <= b.left || b.right <= a.left || a.bottom <= b.top || b.bottom <= a.top;
// A bubble with a text of this many letters, about 8 wide each, in rows of 20.
const bubbleSize = (letters: number, maxWidth: number) => {
  const width = Math.min(maxWidth, letters * 8 + 28);
  return { width, height: Math.ceil((letters * 8) / (width - 28)) * 20 + 23 };
};

describe.each([
  [640, 360],
  [844, 390],
  [1024, 768],
])("the market at %i x %i", (screenWidth, screenHeight) => {
  const base = layoutFor(screenWidth, screenHeight, 2, 4);
  const layout = villageLayout(base, model, MARKET);
  const change = layout.change!;
  const size = { width: layout.scene, height: layout.view.height };
  const through = (camera: Camera) => {
    const matrix = viewProjection(camera, size);
    return (point: Vec3) => project(matrix, point, size);
  };
  const smallest = SMALLEST / layout.scale;
  const count = through(views.work);
  const drawer = through(drawerView);
  // The drawer is 88 high, and the tray ends 93 over the bottom and is 54 high.
  const trayTop = size.height - 147;

  // From the chin to the forehead, and from ear to ear.
  const faceOf = (view: ReturnType<typeof through>, name: string, at: Spot, turn: number) => {
    const rows = bodyAt(name, at, turn);
    const head = model.bones[bone("head")]!.head;
    const on = (x: number, y: number) =>
      view(pointOn(rows, bone("head"), [head[0] + x, head[1] + y, head[2]]));
    return {
      left: on(-0.18, 0.2).x,
      right: on(0.18, 0.2).x,
      top: on(0, 0.33).y,
      bottom: on(0, 0.06).y,
    };
  };
  const facesIn = (view: ReturnType<typeof through>, nenek: ReadonlyArray<Spot>) => [
    ...CUSTOMERS.map((name) => faceOf(view, name, MARKET.station.at, MARKET.station.turn)),
    faceOf(view, "Tala", MARKET.tala.at, MARKET.tala.turn),
    ...nenek.map((at) => faceOf(view, "Nenek", at, 0)),
  ];

  const goods = slotsFor(2, MARKET.trays).flatMap(([x, y], tray) =>
    Object.values(MARKET.goods).map(({ part, size: scale }) => {
      const { first, count: many } = partOf(model, part);
      const points = [...new Set(model.indices.subarray(first, first + many))].map((corner) => {
        const [px, py, pz] = [0, 4, 8].map((axis) =>
          data.getFloat32(corner * STRIDE + OFFSETS.position + axis, true),
        );
        return count([x + px! * scale, TRAY + py! * scale, -y + pz! * scale]);
      });
      return { name: part, tray, points };
    }),
  );

  test("goods and tags are easy to tap, and cover each other nowhere", () => {
    const { items } = targetsOf(layout, {});
    const wide = layout.small ? 54 : 70;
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
      const y = (Math.min(...ys) + Math.max(...ys)) / 2;
      expect(hit(items, x, y, smallest), `${name} on tray ${tray}`).toBe(tray);
      for (const [i, box] of layout.items.entries()) {
        const middle = box.x + box.width / 2;
        const top = box.y + box.height - 44;
        const covered = points.filter(
          (point) => Math.abs(point.x - middle) < wide / 2 && point.y > top,
        );
        expect(covered, `${name} under tag ${i}`).toEqual([]);
      }
    }
  });

  test("Tala and Nenek are in the picture, and neither hides the other", () => {
    for (const view of [count, drawer]) {
      const tala = faceOf(view, "Tala", MARKET.tala.at, MARKET.tala.turn);
      const nenek = faceOf(view, "Nenek", MARKET.nenek.at, MARKET.nenek.turn);
      expect(nenek.right).toBeLessThan(tala.left + 8);
      expect(tala.right).toBeLessThan(size.width);
    }
  });

  test("no bubble, box or bar covers a face, at the counter and while change is given", () => {
    const boxes = (
      spot: typeof change.bubble,
      hint: typeof change.hint,
      // The longest of what is said there.
      letters: { bubble: number; hint: number },
    ) => {
      const own = bubbleSize(letters.bubble, spot.maxWidth);
      const help = bubbleSize(letters.hint, hint.maxWidth);
      const right = size.width - hint.right;
      return {
        bubble: {
          left: spot.x,
          right: spot.x + own.width,
          top: spot.bottom === undefined ? spot.y : size.height - spot.bottom - own.height,
          bottom: spot.bottom === undefined ? spot.y + own.height : size.height - spot.bottom,
        },
        hint: {
          left: right - help.width,
          right,
          top: hint.top ?? size.height - hint.bottom! - help.height,
          bottom: hint.top === undefined ? size.height - hint.bottom! : hint.top + help.height,
        },
      };
    };
    const guide = bubbleSize(47, change.guide.maxWidth);
    const guideRight = size.width - change.guide.right;
    const meterWide = layout.wide ? 90 : 72;
    const shown = [
      {
        view: count,
        boxes: {
          // "Halo, saya beli ini, ya!" and "Mulai dari 9. Lalu hitung 8 lagi."
          ...boxes(layout.bubble, layout.hint, { bubble: 24, hint: 34 }),
          meter: {
            left: layout.meter.x,
            right: layout.meter.x + meterWide,
            top: layout.meter.y,
            bottom: layout.meter.y + 24,
          },
        },
      },
      {
        view: drawer,
        boxes: {
          // "Pakai uang di laci, ya." and "Mulai dari 8. Hitung ke 10, lalu ke 20."
          ...boxes(change.bubble, change.hint, { bubble: 23, hint: 40 }),
          guide: {
            left: guideRight - guide.width,
            right: guideRight,
            top: size.height - change.guide.bottom - guide.height,
            bottom: size.height - change.guide.bottom,
          },
          // Her blocks beside three pieces of money, under a row of text.
          blocks: {
            left: guideRight - 244,
            right: guideRight,
            top: size.height - change.hint.bottom! - 80,
            bottom: size.height - change.hint.bottom!,
          },
          amount: {
            left: change.amount.x,
            right: change.amount.x + 74,
            top: change.amount.y,
            bottom: change.amount.y + 54,
          },
        },
      },
    ];
    for (const { view, boxes: all } of shown) {
      const faces = facesIn(view, [MARKET.nenek.at, MARKET.helping.at(-1)!]);
      for (const [name, box] of Object.entries(all)) {
        expect(box.left, name).toBeGreaterThanOrEqual(0);
        expect(box.right, name).toBeLessThanOrEqual(size.width);
        expect(box.top, name).toBeGreaterThan(48);
        for (const [i, face] of faces.entries()) {
          // Her home is empty while she helps.
          if (!["hint", "guide", "blocks"].includes(name) || i !== CUSTOMERS.length + 1) {
            expect(apartBoxes(box, face), `${name} on face ${i}`).toBe(true);
          }
        }
      }
    }
    // A customer's words also leave the faces of those who wait. In the full queue of 2-4 too.
    for (const { view, boxes: all } of shown) {
      for (const [place, { at, turn }] of MARKET.queue.entries()) {
        for (const name of CUSTOMERS) {
          const free = apartBoxes(all.bubble, faceOf(view, name, at, turn));
          expect(free, `the bubble on ${name}, place ${place}`).toBe(true);
        }
      }
    }
    // Over the tray and the drawer.
    for (const face of facesIn(drawer, [MARKET.nenek.at])) {
      expect(face.bottom).toBeLessThan(trayTop);
    }
  });

  test("the open hand is over the tray, clear of the bag, where the change goes", () => {
    const [x, y] = MARKET.bag.given;
    const left = drawer([x - 0.12, 0.8, -y]).x;
    for (const name of CUSTOMERS) {
      const palm = drawer(palmOf(name));
      expect(palm.y, name).toBeLessThan(trayTop - 8);
      expect(palm.x, name).toBeLessThan(left);
      expect(Math.hypot(palm.x - change.hand.x, palm.y - change.hand.y), name).toBeLessThan(14);
    }
  });
});

test.each(STAGE_IDS)("every good and note of %s is drawn", (stage) => {
  const things = createThings(model, stage, MARKET);
  const layout = layoutFor(844, 390, 2, (STAGES[stage] as Stage).waiting);
  const seen = new Set<unknown>();
  for (const { shift, moments, now } of played(100, stage)) {
    const drawn = things(layout, shift, moments, now, false);
    for (const { part } of drawn) {
      seen.add(part);
    }
    const { phase, items, payment, regular } = shift.customer;
    if (phase === "asking" && isStocked(moments, now)) {
      for (const { kind } of items) {
        expect(drawn.some(({ part }) => part === partOf(model, MARKET.goods[kind]!.part))).toBe(
          true,
        );
      }
    }
    if (phase === "change" && moments.stepOf!(shift, moments, now) === "take") {
      expect(drawn.some(({ part }) => part === partOf(model, `Uang${payment}`))).toBe(true);
      expect(model.people.has(MARKET.looks[regular]!)).toBe(true);
    }
  }
  expect([...seen].includes(partOf(model, "Note"))).toBe(false);
  const strollers = ["Villager_1", "Villager_2"].map((name) => model.people.get(name)!.part);
  expect(strollers.some((part) => seen.has(part))).toBe(stage !== "2-4");
});

const people = new Map([...model.people].map(([name, { part }]) => [part, name]));
const standing = (drawn: ReadonlyArray<Drawn3>) =>
  drawn.flatMap(({ part, rows }) => {
    const name = people.get(part);
    return name ? [{ name, x: rows[3]!, z: rows[11]! }] : [];
  });

test.each(STAGE_IDS)("in %s nobody jumps, and nobody walks into another", (stage) => {
  const things = createThings(model, stage, MARKET);
  const layout = layoutFor(844, 390, 2, (STAGES[stage] as Stage).waiting);
  let before = new Map<string, { x: number; z: number }>();
  for (const { shift, moments, now } of played(20, stage)) {
    const all = standing(things(layout, shift, moments, now, false));
    for (const [i, one] of all.entries()) {
      const was = before.get(one.name);
      // The queue steps up in half a second, and its places are far apart.
      if (was) {
        expect(
          Math.hypot(one.x - was.x, one.z - was.z) / 0.02,
          `${one.name} at ${now}`,
        ).toBeLessThan(7.5);
      }
      for (const other of all.slice(i + 1)) {
        if (![one.name, other.name].every((name) => name === "Tala" || name === "Nenek")) {
          expect(
            Math.hypot(one.x - other.x, one.z - other.z),
            `${one.name} and ${other.name} at ${now}`,
          ).toBeGreaterThan(0.55);
        }
      }
    }
    before = new Map(all.map((one) => [one.name, one]));
  }
});

test.each(STAGE_IDS)("a pause holds %s, and reduced motion moves nobody", (stage) => {
  const things = createThings(model, stage, MARKET);
  const layout = layoutFor(844, 390, 2, (STAGES[stage] as Stage).waiting);
  const seen = new Map<string, string>();
  for (const [i, { shift, moments, now }] of [...played(50, stage)].entries()) {
    if (i % 40 === 0) {
      const at = () => things(layout, shift, moments, now, false);
      expect(at()).toEqual(at());
    }
    const drawn = things(layout, shift, moments, now, true);
    expect(drawn.every(({ mood }) => mood !== "blink")).toBe(true);
    // Between two things that happen, the same picture.
    const { departure, closedAt, payingAt, takenAt, arrivedAt } = moments;
    const since = (at: number | undefined, ...marks: Array<number>) =>
      at === undefined ? [] : marks.map((mark) => now - at >= mark);
    const state = JSON.stringify([
      shift.index,
      shift.customer.phase,
      shift.customer.misses,
      shift.customer.changeMisses,
      drawn.map(({ mood }) => mood),
      payingAt,
      takenAt,
      departure?.at,
      closedAt,
      moments.stepOf!(shift, moments, now),
      since(arrivedAt, 350, WALK_MS),
      since(departure?.at, 300, departure?.hold ?? 0, (departure?.hold ?? 0) + WALK_MS),
      since(closedAt, 2000),
    ]);
    const picture = JSON.stringify(drawn.map(({ rows }) => [...rows]));
    expect(seen.get(state) ?? picture, state).toBe(picture);
    seen.set(state, picture);
  }
  expect(seen.size).toBeGreaterThan(20);
});

test.each(STAGE_IDS)("%s: the camera rests while the child counts, and never jumps", (stage) => {
  let before: Camera | undefined;
  let rested = 0;
  for (const { shift, moments, now } of played(16, stage)) {
    const camera = cameraAt(views, shift, moments, now, false);
    const { phase } = shift.customer;
    const here = moments.departure?.index !== shift.index;
    if (here && phase === "asking" && isStocked(moments, now)) {
      expect(camera, `at ${now}`).toBe(views.work);
    }
    if (moments.stepOf!(shift, moments, now) === "open") {
      expect(camera, `at ${now}`).toBe(drawerView);
      rested++;
    }
    if (before) {
      const moved = Math.hypot(...camera.position.map((v, i) => v - before!.position[i]!));
      expect(moved, `at ${now}`).toBeLessThan(0.5);
      expect(Math.abs(camera.yfov - before.yfov), `at ${now}`).toBeLessThan(0.02);
    }
    before = camera;
    // With reduced motion it is always at one of its places.
    expect(Object.values(views)).toContain(cameraAt(views, shift, moments, now, true));
  }
  expect(rested).toBeGreaterThan(50);
});

test("Nenek comes as the drawer opens in 2-1, and walks", () => {
  const things = createThings(model, "2-1", MARKET);
  const layout = layoutFor(844, 390, 2);
  const nenek = model.people.get("Nenek")!.part;
  let came = false;
  for (const { shift, moments, now } of played(50, "2-1")) {
    if (shift.index > 0) {
      break;
    }
    const step = moments.stepOf!(shift, moments, now);
    const body = things(layout, shift, moments, now, false).find(({ part }) => part === nenek)!;
    const off = Math.hypot(
      body.rows[3]! - MARKET.nenek.at[0],
      -body.rows[11]! - MARKET.nenek.at[1],
    );
    if (step === "take") {
      expect(off).toBeLessThan(0.01);
    }
    if (step === "open" && now - moments.takenAt! > 1800) {
      expect(off).toBeGreaterThan(0.2);
      came = true;
    }
  }
  expect(came).toBe(true);
});
