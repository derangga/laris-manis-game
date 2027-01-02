// World 5: the hypermarket, with its pair of twins, its two notes, its big items, its rush and its
// midnight sale.
import { describe, expect, test } from "bun:test";
import "@laris/game/deals";
import type { Shift } from "@laris/game/shift";
import type { ItemKind, StageId } from "@laris/game/stages";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import { pointOn, stanceAt } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { isHelping } from "../shift/help";
import { layoutFor } from "../shift/layout";
import type { Layout, Rect } from "../shift/layout";
import { waitingNow } from "../shift/people";
import { backdropThings, duskAt, duskOf } from "./backdrop";
import { cameraAt, viewsOf } from "./camera";
import { mirrored, partOf } from "./figures";
import { HYPERMARKET } from "./hypermarket-place";
import { villageLayout } from "./layout";
import { apartBoxes, boxOf, bubbleSize, cornersOf, standing, wholeFace } from "./measure";
import type { Box } from "./measure";
import { behind, crossed, readChain } from "./models";
import { played } from "./played";
import type { Played } from "./played";
import { createThings } from "./things";

const model = await readChain(
  "village",
  "market-people",
  "bakery-people",
  "minimarket-people",
  "hypermarket-people",
  "hypermarket",
);
const SIZES: ReadonlyArray<readonly [number, number]> = [
  [640, 360],
  [844, 390],
  [1024, 768],
];
const STAGE_IDS: ReadonlyArray<StageId> = ["5-1", "5-2", "5-3", "5-4"];
const views = viewsOf(model, HYPERMARKET);
const CHILDREN = await behind(model);
// It has both children, for the corners of whoever is drawn.
const [, [, both]] = CHILDREN;

const layoutOf = (width: number, height: number, waiting = 2) =>
  villageLayout(layoutFor(width, height, 2, waiting), model, HYPERMARKET);
const through = (camera: Camera, layout: Layout) => {
  const size = { width: layout.scene, height: layout.view.height };
  const matrix = viewProjection(camera, size);
  return (point: Vec3) => project(matrix, point, size);
};

// Each body is measured often.
const corners = new Map<string, ReturnType<typeof cornersOf>>();
const cornersFor = (name: string) => {
  const known = corners.get(name) ?? cornersOf(both, name);
  corners.set(name, known);
  return known;
};
const faceIn = (view: ReturnType<typeof through>, name: string, rows: Float32Array): Box =>
  boxOf(
    cornersFor(name)
      .filter(({ face }) => face)
      .map(({ at, bone }) => view(pointOn(rows, bone, at))),
  );
const partBox = (view: ReturnType<typeof through>, name: string, rows: Float32Array): Box =>
  boxOf(cornersFor(name).map(({ at }) => view(pointOn(rows, 0, at))));

const drawnAs = (drawn: ReadonlyArray<Drawn3>, name: string) =>
  drawn.filter(({ part }) => part === partOf(model, name));

// A frame of the game as the page has it.
function frames(stage: StageId, frame: number, ahead: 0 | 1, quit: number, upset?: number) {
  let done = upset === undefined;
  const close = (shift: Shift, now: number): Shift => {
    if (done || now < upset! || shift.clock.kind !== "running") {
      return shift;
    }
    done = true;
    return { ...shift, clock: { ...shift.clock, endsAt: now } };
  };
  return played(frame, stage, ahead, quit, { pick: 0, upset: close });
}

function first(stage: StageId, when: (frame: Played) => boolean): Played {
  for (const frame of frames(stage, 100, 0, Infinity)) {
    if (when(frame)) {
      return frame;
    }
  }
  throw new Error("Never came");
}

const everyoneIs = (name: string) => ({
  ...HYPERMARKET,
  looks: Object.fromEntries(Object.keys(HYPERMARKET.looks).map((look) => [look, name])),
});

const PAIR = new Set(["Kembar", "Kembar_2"]);
const room = (a: string, b: string) =>
  [a, b].some((n) => n === "Kuat" || PAIR.has(n)) ? 0.7 : 0.55;

describe.each(STAGE_IDS)("in %s", (stage) => {
  const layout = layoutOf(640, 360);
  const view = through(views.work, layout);
  // Past the edge of the picture, with a little of the body to spare.
  const outside = ({ x, y }: { x: number; y: number }) => {
    const { x: across } = view([x, 0.9, -y]);
    return across < -12 || across > layout.scene + 12;
  };

  test("nobody walks into another or the counter, and nobody jumps", () => {
    const runs: ReadonlyArray<readonly [ahead: 0 | 1, quit: number, upset?: number]> = [
      [0, Infinity],
      [1, Infinity],
      [0, 9000],
      // The shop closes in the middle of things, in 5-3 while it is full.
      [0, Infinity, 12_000],
      [0, Infinity, 25_000],
    ];
    for (const [ahead, quit, upset] of runs) {
      const things = createThings(model, stage, HYPERMARKET);
      let before: ReturnType<typeof standing> | undefined;
      for (const { shift, moments, now } of frames(stage, 50, ahead, quit, upset)) {
        const all = standing(model, things(layout, shift, moments, now, false));
        const at = `${stage} ${ahead} ${quit} ${upset} at ${now} (${shift.index})`;
        for (const [i, one] of all.entries()) {
          const own = one.name === "Tala" || one.name === "Nenek";
          expect(!own && one.x > -1.5 && one.y > -0.45, `${one.name} in the counter, ${at}`).toBe(
            false,
          );
          expect(one.y, `${one.name} in the table, ${at}`).toBeGreaterThan(-1.8);
          for (const other of all.slice(i + 1)) {
            const theirs = PAIR.has(one.name) && PAIR.has(other.name);
            const ours = own && (other.name === "Tala" || other.name === "Nenek");
            if (!theirs && !ours && !(outside(one) && outside(other))) {
              expect(
                Math.hypot(one.x - other.x, one.y - other.y),
                `${one.name} ${one.x.toFixed(2)} ${one.y.toFixed(2)} and ${other.name} ${other.x.toFixed(2)} ${other.y.toFixed(2)}, ${at}`,
              ).toBeGreaterThan(room(one.name, other.name));
            }
          }
        }
        if (before) {
          for (const [list, others] of [
            [all, before],
            [before, all],
          ] as const) {
            for (const one of list) {
              const near = others.some(
                (other) =>
                  other.name === one.name && Math.hypot(one.x - other.x, one.y - other.y) < 0.75,
              );
              expect(near || outside(one), `${one.name} jumps at ${one.x} ${one.y}, ${at}`).toBe(
                true,
              );
            }
          }
        }
        before = all;
      }
    }
  }, 60_000);
});

describe.each(crossed(CHILDREN, SIZES))("behind %s at %i x %i", (child, width, height, model) => {
  const two = layoutOf(width, height);
  const meterBox = (layout: Layout): Rect => ({
    ...layout.meter,
    width: layout.wide ? 90 : 72,
    height: 24,
  });
  const rectBox = ({ x, y, width: w, height: h }: Rect): Box => ({
    left: x,
    right: x + w,
    top: y,
    bottom: y + h,
  });

  test.each(STAGE_IDS)(
    "in %s no sign, note or big item covers a face, and the notes are under their button",
    (stage) => {
      const things = createThings(model, stage, HYPERMARKET);
      const seen = { sign: 0, big: 0, notes: 0 };
      const pages = new Map([1, 2, 4].map((n) => [n, layoutOf(width, height, n)]));
      let i = 0;
      for (const { shift, moments, now } of [0, 1].flatMap((ahead) => [
        ...frames(stage, 100, ahead as 0 | 1, Infinity),
      ])) {
        const page = pages.get(waitingNow(shift))!;
        const drawn = things(page, shift, moments, now, false);
        const view = through(cameraAt(views, shift, moments, now, false), page);
        const at = `${stage} at ${now} (${shift.index} ${shift.customer.phase})`;
        const people = standing(model, drawn);
        const faces = () =>
          people.map(({ name, rows }) => [name, faceIn(view, name, rows)] as const);
        const clear = (what: string, box: Box, but: ReadonlyArray<string> = []) => {
          for (const [name, face] of faces()) {
            // Off the picture nobody sees it.
            if (face.right > 0 && !but.includes(name)) {
              expect(apartBoxes(box, face), `${what} on ${name}, ${at}`).toBe(true);
            }
          }
        };
        // The words of a sign, not its board or its strings.
        for (const name of ["Buka", "Obral"]) {
          for (const { rows } of drawnAs(drawn, name)) {
            if (i++ % 3 === 0) {
              seen.sign++;
              // Not while a crowd waits, nor while Nenek speaks.
              expect(waitingNow(shift), at).toBeLessThan(4);
              expect(isHelping(shift.customer), at).toBe(false);
              const words = boxOf(
                cornersFor(name)
                  .filter(({ at: [x, y] }) => y < 1.7 && Math.abs(x + 0.66) < 0.6)
                  .map(({ at: p }) => view(pointOn(rows, 0, p))),
              );
              clear(name, words);
            }
          }
        }
        const notes = ["Uang50", "Uang100"].flatMap((name) =>
          drawnAs(drawn, name).map(({ rows }) => partBox(view, name, rows)),
        );
        // In the hand, once it is out, or on the counter.
        const step = moments.stepOf?.(shift, moments, now);
        const held = shift.customer.phase === "paying" && now - (moments.payingAt ?? now) > 500;
        const lies = step === "take" && now - (moments.takenAt ?? now) > 400;
        if (held || lies) {
          const due = shift.customer.payment!;
          expect(notes.length, at).toBe(due > 100 ? 2 : 1);
          for (const note of notes) {
            seen.notes++;
            const [x, y] = [(note.left + note.right) / 2, (note.top + note.bottom) / 2];
            const button = rectBox(page.money);
            expect(
              x > button.left && x < button.right && y > button.top && y < button.bottom,
              `the button of a note, ${at}`,
            ).toBe(true);
            clear("a note", note);
          }
        }
        for (const name of ["Kipas", "Penanak"]) {
          for (const { rows } of drawnAs(drawn, name)) {
            seen.big++;
            const big = partBox(view, name, rows);
            clear(name, big);
            // On the counter, and while the money is there.
            if (shift.customer.phase === "paying" || shift.customer.phase === "change") {
              expect(apartBoxes(big, rectBox(page.money)), `${name} on the money, ${at}`).toBe(
                true,
              );
              for (const note of notes) {
                expect(apartBoxes(big, note), `${name} on a note, ${at}`).toBe(true);
              }
            }
          }
        }
      }
      expect(seen.sign > 0).toBe(two.wide && stage !== "5-3");
      expect(seen.notes).toBeGreaterThan(0);
      expect(seen.big > 0).toBe(stage === "5-4");
    },
    60_000,
  );

  test("the big item of every customer covers no face, on the counter and on the way out", () => {
    const { shift, moments, now } = first("5-4", ({ shift }) => shift.customer.phase === "change");
    for (const name of Object.values(HYPERMARKET.looks)) {
      // Who is drawn comes from the seed, so everyone is renamed.
      const things = createThings(model, "5-4", everyoneIs(name));
      for (const [kind, part] of Object.entries(HYPERMARKET.big!.parts)) {
        const item = { ...shift.customer.items[0]!, kind: kind as ItemKind };
        const customer = { ...shift.customer, items: [item] };
        // They stand for a gap, or in a rush only a moment.
        for (const hold of [2000, 350]) {
          const departure = { index: shift.index, at: now, hold, served: true, total: 0, customer };
          const gone = {
            ...moments,
            arrivedAt: now,
            departure: { ...departure, changed: true, payingAt: moments.payingAt },
          };
          for (let t = 0; t <= 3600; t += 100) {
            const drawn = things(
              two,
              { ...shift, customer, index: shift.index + Number(t > 0) },
              t > 0 ? gone : moments,
              now + t,
              false,
            );
            const view = through(cameraAt(views, shift, moments, now + t, false), two);
            const big = drawnAs(drawn, part);
            expect(big.length).toBeGreaterThan(0);
            const box = partBox(view, part, big[0]!.rows);
            for (const one of standing(model, drawn)) {
              const face = faceIn(view, one.name, one.rows);
              if (face.right > 0) {
                expect(apartBoxes(box, face), `${part} of ${name} on ${one.name} at ${t}`).toBe(
                  true,
                );
              }
            }
          }
        }
      }
    }
  }, 60_000);

  test("the bar covers no face of the twins or of Kuat", () => {
    const view = through(views.work, two);
    const bar = rectBox(meterBox(two));
    const { at, turn } = HYPERMARKET.station;
    for (const name of ["Kembar", "Kuat"]) {
      const things = createThings(model, "5-4", everyoneIs(name));
      const asking = first("5-4", ({ now }) => now > 3000);
      const drawn = things(two, asking.shift, asking.moments, asking.now, false);
      const here = standing(model, drawn).filter(
        (one) => Math.hypot(one.x - at[0], one.y - at[1]) < 0.8,
      );
      expect(here.length, `${name} at ${turn}`).toBe(name === "Kembar" ? 2 : 1);
      for (const one of here) {
        const face = wholeFace(model, view, one.name, one.rows);
        // It may touch a chin from below.
        expect(apartBoxes(bar, { ...face, bottom: face.bottom - 4 }), one.name).toBe(true);
      }
    }
  });

  test("bubble, hint, guide, bar and money are in the scene and off the faces", () => {
    const view = through(views.work, two);
    const size = { width: two.scene, height: two.view.height };
    const change = two.change!;
    const spot = (at: typeof two.bubble, letters: number) => {
      const { width: w, height: h } = bubbleSize(letters, at.maxWidth);
      const bottom = at.bottom === undefined ? at.y + h : size.height - at.bottom;
      return { left: at.x, right: at.x + w, top: bottom - h, bottom };
    };
    const help = (
      hint: Pick<Layout["hint"], "right" | "bottom" | "maxWidth">,
      w: number,
      h: number,
    ) => {
      const right = size.width - hint.right;
      const bottom = size.height - hint.bottom!;
      return { left: right - w, right, top: bottom - h, bottom };
    };
    const hint = bubbleSize(34, change.hint.maxWidth);
    const guide = bubbleSize(47, change.guide.maxWidth);
    const boxes = {
      bubble: spot(two.bubble, 24),
      given: spot(change.bubble, 23),
      hint: help(change.hint, hint.width, hint.height),
      guide: help(change.guide, guide.width, guide.height),
      meter: rectBox(meterBox(two)),
      money: rectBox(two.money),
    };
    const things = createThings(model, "5-1", HYPERMARKET);
    const at = HYPERMARKET.station;
    const start = first("5-1", () => true);
    const drawn = things(two, start.shift, start.moments, 3000, true);
    const people = standing(model, drawn).filter(({ name }) => name !== "Nenek");
    // Her words and drawings go over the customer's head and part of the queue.
    const queued = new Set(people.filter(({ x }) => x < -2.6));
    for (const [name, box] of Object.entries(boxes)) {
      expect(box.left, name).toBeGreaterThanOrEqual(0);
      expect(box.right, name).toBeLessThanOrEqual(size.width);
      expect(box.top, name).toBeGreaterThan(48);
      expect(box.bottom, name).toBeLessThanOrEqual(size.height);
      const over = ["hint", "guide"].includes(name);
      // The money is the button of the one who pays, and lies over their chin, as in every world.
      const own = (p: (typeof people)[number]) =>
        name === "money" && Math.hypot(p.x - at.at[0], p.y - at.at[1]) < 0.3;
      for (const one of people.filter((p) => !own(p) && (!over || !queued.has(p)))) {
        const face = wholeFace(model, view, one.name, one.rows);
        const chin = name === "meter" ? 4 : 0;
        expect(
          apartBoxes(box, { ...face, bottom: face.bottom - chin }),
          `${name} ${one.name}`,
        ).toBe(true);
      }
    }
  });
});

describe("the rush of 5-3", () => {
  const behind = (drawn: ReadonlyArray<Drawn3>) =>
    standing(model, drawn).filter(
      ({ name, x }) => !new Set(["Tala", "Nenek", "Kembar_2"]).has(name) && x < -2.2,
    );
  const at = (still: boolean, index: number, after: number) => {
    const things = createThings(model, "5-3", HYPERMARKET);
    for (const { shift, moments, now } of frames("5-3", 50, 0, Infinity)) {
      if (shift.index === index && now - moments.arrivedAt >= after) {
        const page = layoutOf(844, 390, waitingNow(shift));
        return behind(things(page, shift, moments, now, still));
      }
    }
    throw new Error("Never came");
  };

  test("one waits before, four during it, and one after", () => {
    expect(at(false, 0, 2000)).toHaveLength(1);
    expect(at(false, 1, 1800)).toHaveLength(4);
    expect(at(false, 2, 1800)).toHaveLength(4);
    expect(at(false, 3, 2000)).toHaveLength(1);
  });

  test("they are all in before Serbu! ends, on their places", () => {
    const places = HYPERMARKET.queue.map(({ at: [x, y] }) => `${x} ${y}`);
    const stands = at(false, 1, 1800).map(({ x, y }) => `${+x.toFixed(2)} ${+y.toFixed(2)}`);
    expect(stands.toSorted()).toEqual(places.toSorted());
  });

  test("with reduced motion the crowd is there, or gone, at once", () => {
    expect(at(true, 1, 0)).toHaveLength(4);
    expect(at(true, 3, 0)).toHaveLength(1);
  });

  test("those who are too many turn around and walk out", () => {
    expect(at(false, 3, 200).length).toBeGreaterThan(1);
  });
});

test("the picture is a function of the game clock, and reduced motion blinks nobody", () => {
  const layout = layoutOf(640, 360);
  for (const stage of STAGE_IDS) {
    const things = createThings(model, stage, HYPERMARKET);
    let i = 0;
    for (const { shift, moments, now } of frames(stage, 100, 0, Infinity)) {
      if (i++ % 20 !== 0) {
        continue;
      }
      expect(things(layout, shift, moments, now, false)).toEqual(
        things(layout, shift, moments, now, false),
      );
      const still = things(layout, shift, moments, now, true);
      expect(still.every(({ mood }) => mood !== "blink")).toBe(true);
    }
  }
});

test("5-4 is a bright midnight sale, and its results keep the night", () => {
  const has = (drawn: ReadonlyArray<Drawn3>, name: string) => drawnAs(drawn, name).length > 0;
  // Only a wide phone has room for a sign.
  const layout = layoutOf(844, 390);
  expect([layout.wide, layoutOf(640, 360).wide]).toEqual([true, false]);
  for (const stage of STAGE_IDS) {
    const night = stage === "5-4";
    const things = createThings(model, stage, HYPERMARKET);
    // A later customer: the sign is left out while Nenek guides the first one, and in all of 5-3.
    const { shift, moments, now } = first(stage, ({ shift }) => shift.index === 4);
    const drawn = things(layout, shift, moments, now, false);
    expect(["View_Night", "Bulbs", "Obral"].map((name) => has(drawn, name))).toEqual([
      night,
      night,
      night,
    ]);
    expect([has(drawn, "View_Day"), has(drawn, "Buka")]).toEqual([
      !night,
      !night && stage !== "5-3",
    ]);
    expect(has(drawn, "Shutter")).toBe(false);
    expect(duskOf(HYPERMARKET, stage)).toBe(0);
    const shop = { place: HYPERMARKET, stage, served: 2 };
    for (const backdrop of ["cheer", "closing"] as const) {
      const behind = backdropThings(model, backdrop, 9, false, shop);
      expect(has(behind, "View_Night")).toBe(night);
      expect(has(behind, "Bulbs")).toBe(night);
      expect(has(behind, "Buka") || has(behind, "Obral")).toBe(false);
      expect(has(behind, "Shutter")).toBe(backdrop === "closing");
      expect(has(behind, "View_Evening")).toBe(!night && backdrop === "closing");
      expect(has(behind, "View_Day")).toBe(!night && backdrop === "cheer");
    }
  }
  expect(duskAt("closing", 9, false, duskOf(HYPERMARKET, "5-4"))).toBe(1);
});

test("a mirrored stance gives the other arm the wave", () => {
  const stance = stanceAt(model, "Wave", 12);
  const other = mirrored(model, stance);
  const turn = (of: Float32Array, name: string) => {
    const i = model.bones.findIndex((bone) => bone.name === name) * 4;
    return [...of.subarray(i, i + 4)];
  };
  const [x, y, z, w] = turn(stance, "upper_arm.R");
  expect(turn(other, "upper_arm.L")).toEqual([x!, -y!, -z!, w!]);
  expect(mirrored(model, other)).toEqual(stance);
});
