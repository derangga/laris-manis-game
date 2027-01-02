// World 4: the minimarket, with its two queues and its holiday evening. Also what both places with a
// work table share: the patience bar, and what a customer takes home.
import { describe, expect, test } from "bun:test";
import { customerAt } from "@laris/game/customer";
import { stopTimer } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { Stage, StageId } from "@laris/game/stages";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import type { Vec3 } from "@laris/renderer/3d/math";
import { pointOn } from "@laris/renderer/look3/moves";
import { layoutFor, SMALLEST } from "../shift/layout";
import type { Layout, Rect } from "../shift/layout";
import { hudOf, WALK_MS } from "../shift/moments";
import { holds } from "../world/bread/packing";
import { backdropThings, duskAt, duskOf } from "./backdrop";
import { BAKERY } from "./bakery-place";
import { cameraAt, viewsOf } from "./camera";
import { partOf } from "./figures";
import type { Spot } from "./figures";
import { villageLayout } from "./layout";
import { apartBoxes, bodyAt, boxOf, bubbleSize, cornersOf, standing, wholeFace } from "./measure";
import type { Box } from "./measure";
import { MINIMARKET } from "./minimarket-place";
import { behind, crossed, readChain } from "./models";
import { lengthOf, onTrail, walkMsOf } from "./places";
import type { Place, Stand } from "./places";
import { played } from "./played";
import type { Played } from "./played";
import { createThings } from "./things";

const model = await readChain(
  "village",
  "market-people",
  "bakery-people",
  "minimarket-people",
  "minimarket",
);
const bakeryModel = await readChain("village", "market-people", "bakery-people", "bakery");
const SIZES: ReadonlyArray<readonly [number, number]> = [
  [640, 360],
  [844, 390],
  [1024, 768],
];
const STAGE_IDS: ReadonlyArray<StageId> = ["4-1", "4-2", "4-3", "4-4"];
const CUSTOMERS = Object.values(MINIMARKET.looks);
const queues = MINIMARKET.queues!;
const views = viewsOf(model, MINIMARKET);
const CHILDREN = await behind(model);
const PLACES = [
  {
    name: "the bakery",
    place: BAKERY,
    model: bakeryModel,
    children: await behind(bakeryModel),
    stages: ["3-1", "3-3", "3-4"],
    holds,
  },
  {
    name: "the minimarket",
    place: MINIMARKET,
    model,
    children: CHILDREN,
    stages: STAGE_IDS,
    holds: undefined,
  },
] as const;

const through = (camera: Camera, layout: Layout) => {
  const size = { width: layout.scene, height: layout.view.height };
  const matrix = viewProjection(camera, size);
  return (point: Vec3) => project(matrix, point, size);
};
const layoutOf = (place: Place, look: typeof model, width: number, height: number) =>
  villageLayout(layoutFor(width, height, 2, 3), look, place);
const rectBox = ({ x, y, width, height }: Rect): Box => ({
  left: x,
  right: x + width,
  top: y,
  bottom: y + height,
});

describe.each(PLACES)("$name", ({ place, children }) => {
  const name = "behind %s at %i x %i the bar covers no face down to the chin";
  test.each(crossed(children, SIZES))(name, (child, width, height, look) => {
    const layout = layoutOf(place, look, width, height);
    const view = through(viewsOf(look, place).work, layout);
    const bar = rectBox({ ...layout.meter, width: layout.wide ? 90 : 72, height: 24 });
    const who: ReadonlyArray<readonly [string, Stand]> = [
      ...Object.values(place.looks).map((name) => [name, place.station] as const),
      ...Object.values(place.looks).flatMap((name) =>
        place.queue.slice(0, 3).map((stand) => [name, stand] as const),
      ),
      [child, place.tala],
      ["Nenek", place.nenek],
    ];
    for (const [name, { at, turn }] of who) {
      const face = wholeFace(look, view, name, bodyAt(look, name, at, turn));
      expect(apartBoxes(bar, face), name).toBe(true);
    }
    // Over the table, and clear of what stands on the counter.
    const edge = view([place.station.at[0], place.table!.up, -place.table!.y]).y;
    expect(bar.bottom).toBeLessThanOrEqual(edge);
    const things = place.cake
      ? ([
          ["Cake_1", place.cake.at],
          ["Cake_2", place.cake.at],
          ["Kotak", place.boxes!],
        ] as const)
      : [];
    for (const [name, [x, y]] of things) {
      for (const { at } of cornersOf(look, name)) {
        const point = view([x + at[0], 0.64 + at[1], -y + at[2]]);
        const inside =
          point.x > bar.left && point.x < bar.right && point.y > bar.top && point.y < bar.bottom;
        expect(inside, name).toBe(false);
      }
    }
  });
});

const CHOICE = "the choice between two queues behind %s at %i x %i";
describe.each(crossed(CHILDREN, SIZES))(CHOICE, (child, width, height, model) => {
  const layout = layoutOf(MINIMARKET, model, width, height);
  const { picks, bars, other, sorry, hand } = layout.sides!;
  const view = through(views.work, layout);
  const faceOf = (name: string, { at, turn }: Stand) =>
    wholeFace(model, view, name, bodyAt(model, name, at, turn));
  const barBox = ({ x, y }: { x: number; y: number }, wide: number) =>
    rectBox({ x: x - wide / 2, y, width: wide, height: 24 });
  const { left, right } = queues.stands;

  test("the name of a new customer leaves the bar of the other one", () => {
    const { name, meter, scene, view: seen } = layout;
    const end = scene - name!.right;
    const top = seen.height - name!.bottom - 30;
    // "Mbak Pantai", the longest one, or under both bars.
    expect(end - 120 >= other.x + 36 || top >= other.y + 24).toBe(true);
    expect(end).toBeLessThanOrEqual(meter.x);
  });

  test("each button is large, covers its person's face, and leaves the other one", () => {
    for (const [queue, stand] of [left, right].entries()) {
      const rect = picks[queue]!;
      expect(rect.width * layout.scale).toBeGreaterThanOrEqual(SMALLEST);
      expect(rect.height * layout.scale).toBeGreaterThanOrEqual(SMALLEST);
      expect(rect.x).toBeGreaterThanOrEqual(0);
      expect(rect.x + rect.width).toBeLessThanOrEqual(layout.scene);
      expect(rect.y + rect.height).toBeLessThanOrEqual(layout.view.height);
      for (const name of CUSTOMERS) {
        const face = faceOf(name, stand);
        const middle = (face.left + face.right) / 2;
        expect(middle, name).toBeGreaterThan(rect.x);
        expect(middle, name).toBeLessThan(rect.x + rect.width);
        expect(face.top, name).toBeGreaterThan(rect.y);
        expect(face.bottom, name).toBeLessThan(rect.y + rect.height);
      }
    }
    expect(picks[0].x + picks[0].width).toBeLessThanOrEqual(picks[1].x);
  });

  test("no bar, note or hand covers a face", () => {
    const covers: ReadonlyArray<readonly [string, Box, ReadonlyArray<Stand>]> = [
      ["left bar", barBox(bars[0], layout.wide ? 90 : 72), [left, right]],
      ["right bar", barBox(bars[1], layout.wide ? 90 : 72), [left, right]],
      ["bar beside an order", barBox(other, 72), [left, queues.stands.other, queues.stands.behind]],
      // "Maaf, lain kali saja, ya." in one row, or in two on a wide phone.
      [
        "sorry",
        rectBox({ ...sorry, height: layout.wide ? 52 : 33 }),
        [left, queues.stands.other, queues.stands.behind],
      ],
      // The hand hangs from the point.
      ["hand", rectBox({ x: hand.x - 6, y: hand.y, width: 30, height: 36 }), [left, right]],
    ];
    for (const [name, box, stands] of covers) {
      for (const stand of stands) {
        for (const who of CUSTOMERS) {
          expect(apartBoxes(box, faceOf(who, stand)), `${name} on ${who}`).toBe(true);
        }
      }
    }
    expect(apartBoxes(barBox(bars[0], 72), barBox(bars[1], 72))).toBe(true);
    // Its tail points at the one who gives up, and not at who is behind.
    const tip = sorry.x + sorry.tail;
    for (const who of CUSTOMERS) {
      const sad = faceOf(who, queues.stands.other);
      expect(tip > sad.left && tip < sad.right, who).toBe(true);
    }
  });

  test("no bubble covers a face at the counter", () => {
    const change = layout.change!;
    const spot = (at: typeof layout.bubble, letters: number) => {
      const { width: wide, height: high } = bubbleSize(letters, at.maxWidth);
      const bottom = at.bottom === undefined ? at.y + high : layout.view.height - at.bottom;
      return { left: at.x, right: at.x + wide, top: bottom - high, bottom };
    };
    const faces = [
      ...CUSTOMERS.map((name) => faceOf(name, left)),
      faceOf(child, MINIMARKET.tala),
      faceOf("Nenek", MINIMARKET.nenek),
    ];
    for (const [name, box] of [
      ["bubble", spot(layout.bubble, 24)],
      ["given", spot(change.bubble, 23)],
    ] as const) {
      expect(box.top, name).toBeGreaterThan(48);
      for (const [i, face] of faces.entries()) {
        // But for the last hair of a bun.
        expect(apartBoxes(box, { ...face, top: face.top + 2 }), `${name} ${i}`).toBe(true);
      }
    }
  });
});

const nameOf = (shift: Shift, index: number) =>
  MINIMARKET.looks[customerAt(shift.stage, shift.seed, index).regular]!;
// What a hat or a suitcase needs.
const room = (a: string, b: string) =>
  [a, b].some((n) => n === "Koper" || n === "Pantai") ? 0.7 : 0.55;

// The next patience of a queue or of the counter runs out, or the time of the shift, at `when`.
type Upset = "left" | "right" | "counter" | "clock";
const upsetAt = (kind: Upset, when: number) => {
  let done = false;
  // Since when each customer has waited: one who just came has all their patience left.
  const seen = new Map<number, number>();
  const f = (shift: Shift, now: number): Shift => {
    for (const front of shift.queues?.fronts ?? []) {
      if (front && !seen.has(front.index)) {
        seen.set(front.index, now);
      }
    }
    if (done || now < when) {
      return shift;
    }
    if (kind === "clock") {
      // It stands still while a guide is there.
      if (shift.clock.kind !== "running") {
        return shift;
      }
      done = true;
      return { ...shift, clock: { ...shift.clock, endsAt: now } };
    }
    done = true;
    if (kind === "counter") {
      return shift.wait.kind === "patience" && shift.customer.phase === "asking"
        ? { ...shift, wait: { kind: "patience", endsAt: now + 500 } }
        : shift;
    }
    const mine = shift.queues?.fronts[kind === "left" ? 0 : 1];
    if (!mine || mine.meter.kind !== "half" || now - seen.get(mine.index)! < 1500) {
      done = false;
      return shift;
    }
    const fronts = shift.queues.fronts.map((front, queue) =>
      front === mine && queue === (kind === "left" ? 0 : 1)
        ? { ...front, meter: { kind: "half" as const, endsAt: now } }
        : front,
    );
    return { ...shift, queues: { ...shift.queues, fronts: [fronts[0]!, fronts[1]!] } };
  };
  return f;
};

const FRAME = 50;
const layout = layoutOf(MINIMARKET, model, 640, 360);
const seen = through(views.work, layout);
// Past the edge of the picture, with a little of the body to spare.
const outside = ({ x, y }: { x: number; y: number }) => {
  const { x: across } = seen([x, 0.9, -y]);
  return across < -12 || across > layout.scene + 12;
};

// An upset that was applied does not yet mean that somebody gave up.
const cameTrue = (kind: Upset, hit: Shift, shift: Shift) => {
  if (kind === "counter") {
    return shift.customer.phase === "gaveUp";
  }
  if (kind === "clock") {
    return shift.clock.kind === "closing";
  }
  const queue = kind === "left" ? 0 : 1;
  return shift.queues!.fronts[queue]?.index !== hit.queues!.fronts[queue]!.index;
};

const momentAt = (kind: Upset, when: number) => {
  const upset = upsetAt(kind, when);
  let at = Infinity;
  let hit: Shift | undefined;
  return {
    upset: (shift: Shift, now: number) => {
      const next = upset(shift, now);
      if (next !== shift) {
        // The one at the counter has half a second left, and may be served in it.
        at = kind === "counter" ? now + 500 : now;
        hit = next;
      }
      return next;
    },
    reached: ({ shift, now }: Played) => now === at && cameTrue(kind, hit!, shift),
  };
};

// Plays from `from` to `until` and checks every frame. True if a checked frame was `reached`.
function watch(
  stage: StageId,
  pick: 0 | 1 | "turns",
  upset: (shift: Shift, now: number) => Shift,
  from: number,
  until: number,
  reached: (frame: Played) => boolean = () => false,
) {
  let seenIt = false;
  const things = createThings(model, stage, MINIMARKET);
  let before: ReturnType<typeof standing> | undefined;
  let sorrySince = Infinity;
  for (const frame of played(FRAME, stage, 0, Infinity, { pick, upset })) {
    const { shift, moments, now } = frame;
    if (now < from) {
      continue;
    }
    if (now > until) {
      break;
    }
    seenIt ||= reached(frame);
    const all = standing(model, things(layout, shift, moments, now, false));
    const at = `${stage} ${pick} from ${from + 100} at ${now}`;
    for (const [i, one] of all.entries()) {
      const own = one.name === "Tala" || one.name === "Nenek";
      expect(!own && one.x > -1.5 && one.y > -0.45, `${one.name} in the counter, ${at}`).toBe(
        false,
      );
      expect(one.y, `${one.name} in the table, ${at}`).toBeGreaterThan(-1.8);
      for (const other of all.slice(i + 1)) {
        // Off the picture nobody sees how close two are.
        if (
          !(own && (other.name === "Tala" || other.name === "Nenek")) &&
          !(outside(one) && outside(other))
        ) {
          expect(
            Math.hypot(one.x - other.x, one.y - other.y),
            `${one.name} and ${other.name}, ${at}`,
          ).toBeGreaterThan(room(one.name, other.name));
        }
      }
    }
    // Nobody comes in from the right.
    for (const one of before || now === 0 ? all : []) {
      const came = !before?.some(
        (other) => other.name === one.name && Math.hypot(one.x - other.x, one.y - other.y) < 0.75,
      );
      expect(came && seen([one.x, 0.9, -one.y]).x > layout.scene, `${one.name}, ${at}`).toBe(false);
    }
    if (before) {
      // Nobody jumps, and nobody comes or goes in the picture.
      for (const [list, others] of [
        [all, before],
        [before, all],
      ] as const) {
        for (const one of list) {
          const near = others.some(
            (other) =>
              other.name === one.name && Math.hypot(one.x - other.x, one.y - other.y) < 0.75,
          );
          expect(near || outside(one), `${one.name} jumps at ${one.x} ${one.y}, ${at}`).toBe(true);
        }
      }
    }
    before = all;

    // What the page shows of two queues belongs to who stands there.
    const hud = moments.line?.hud(shift, now, false);
    if (!hud) {
      continue;
    }
    const choosing = shift.customer.phase === "choosing";
    const stands = (queue: 0 | 1, spot: Spot) => {
      const name = nameOf(shift, shift.queues!.fronts[queue]!.index);
      return all.find(
        (one) => one.name === name && Math.hypot(one.x - spot[0], one.y - spot[1]) < 0.03,
      );
    };
    for (const queue of [0, 1] as const) {
      const side = queue === 0 ? queues.stands.left : queues.stands.right;
      if (choosing && moments.line!.ready(shift, queue, now)) {
        const one = stands(queue, side.at);
        expect(one, `the pick ${queue}, ${at}`).toBeDefined();
        const bone = model.bones.findIndex(({ name }) => name === "head");
        const [x, y, z] = model.bones[bone]!.head;
        const head = seen(pointOn(one!.rows, bone, [x, y + 0.2, z]));
        const rect = layout.sides!.picks[queue];
        expect(head.x > rect.x && head.x < rect.x + rect.width && head.y > rect.y, at).toBe(true);
      }
      if (hud.bars[queue] !== null) {
        expect(
          stands(queue, choosing ? side.at : queues.stands.other.at),
          `bar ${queue}, ${at}`,
        ).toBeDefined();
      }
    }
    sorrySince = hud.sorry ? Math.min(sorrySince, now) : Infinity;
    // One who gave up on the way is there a walk later.
    if (now - sorrySince >= walkMsOf(queues)("right", "other")) {
      const [x, y] = queues.stands.other.at;
      const sad = standing(model, things(layout, shift, moments, now, false)).filter(
        (one) => one.x <= x + 0.1 && Math.abs(one.y - y) < 1,
      );
      expect(sad.length, `sorry, ${at}`).toBeGreaterThan(0);
    }
  }
  return seenIt;
}

// Every 250 ms of the first customers somebody gives up, or the time ends.
const MOMENTS = Array.from({ length: 160 }, (_, i) => i * 250);
const PICKS = [0, 1, "turns"] as const;
const AFTER = 4500;

// Many MOMENTS come to the same frame or to none, so each frame is drawn once.
function momentsOf(stage: StageId, kind: Upset) {
  const found = new Map<string, { pick: (typeof PICKS)[number]; first: number; last: number }>();
  for (const [i, when] of MOMENTS.entries()) {
    const pick = PICKS[i % 3]!;
    const { upset, reached } = momentAt(kind, when);
    for (const frame of played(FRAME, stage, 0, Infinity, { pick, upset })) {
      if (frame.now > when + AFTER) {
        break;
      }
      if (reached(frame)) {
        const key = `${pick} ${frame.now}`;
        found.set(key, { pick, first: found.get(key)?.first ?? when, last: when });
        break;
      }
    }
  }
  return [...found.values()];
}

describe.each(["4-3", "4-4"] as const)("the two queues of %s", (stage) => {
  test.each(PICKS)(
    "picking %p, nobody walks into anybody, the counter or the table, and nobody jumps",
    (pick) => {
      watch(stage, pick, (shift) => shift, 0, 200_000);
    },
    120_000,
  );

  test.each(["left", "right", "counter", "clock"] as const)(
    "also when %s gives up or ends at any moment",
    (kind) => {
      const found = momentsOf(stage, kind);
      expect(found.length).toBeGreaterThan(0);
      for (const { pick, first, last } of found) {
        const { upset, reached } = momentAt(kind, last);
        const seenIt = watch(stage, pick, upset, first - 100, last + AFTER, reached);
        expect(seenIt, `${pick} at ${last}`).toBe(true);
      }
    },
    120_000,
  );
});

// Front customers give up again and again, now and then both at once, and the timer goes off.
const shaken = (seed: number, timerOffAt: number) => {
  let state = seed;
  const random = () => (state = (state * 48_271) % 2_147_483_647) / 2_147_483_647;
  return (shift: Shift, now: number): Shift => {
    const next = now >= timerOffAt ? stopTimer(shift, now) : shift;
    if (!next.queues || random() > 0.015) {
      return next;
    }
    const endsAt = now + Math.floor(random() * 1500);
    const [who, both] = [random() < 0.5 ? 0 : 1, random() < 0.3];
    const [left, right] = next.queues.fronts.map((front, queue) =>
      front?.meter.kind === "half" && (both || queue === who)
        ? { ...front, meter: { ...front.meter, endsAt } }
        : front,
    );
    return { ...next, queues: { ...next.queues, fronts: [left!, right!] } };
  };
};

test.each([1, 2, 3, 4, 5, 6])(
  "nobody jumps or walks into anybody over random shifts, %i",
  (seed) => {
    watch("4-3", PICKS[seed % 3]!, shaken(seed, seed % 2 ? 40_000 : Infinity), 0, 90_000);
  },
  120_000,
);

test("a walk to a place is no faster than 1.6 m/s, however far", () => {
  const took = walkMsOf(queues);
  const slots = ["left", "right", "other", "behind"] as const;
  for (const from of ["off", ...slots] as const) {
    for (const to of slots) {
      const meters = lengthOf(queues.way(onTrail(queues, from, to).at, to));
      expect(meters / (took(from, to) / 1000), `${from} to ${to}`).toBeLessThan(1.601);
      expect(took(from, to), `${from} to ${to}`).toBeGreaterThanOrEqual(WALK_MS);
    }
  }
  const walks = [took("off", "left"), took("off", "right"), took("other", "right")];
  expect(walks.map((ms) => Math.round(ms / 100) / 10)).toEqual([2.3, 2.7, 2.1]);
});

test("one can be picked once their walk is over, the right one after the aisle is free", () => {
  const took = walkMsOf(queues);
  // When the choice opened, and when the left one could first be picked then.
  let opened: number | undefined;
  let left = Infinity;
  let choices = 0;
  // The right one is picked in the first frame in which they can be.
  for (const { shift, moments, now } of played(FRAME, "4-3", 0, Infinity, { pick: 1 })) {
    if (shift.customer.phase === "choosing") {
      opened ??= now;
      if (moments.line!.ready(shift, 0, now)) {
        left = Math.min(left, now);
      }
      continue;
    }
    if (opened === undefined) {
      continue;
    }
    // The first two come at once. Then the left one steps back, and the right one is new.
    const first = choices === 0;
    const walks = [
      [left, first ? took("off", "left") : WALK_MS],
      [now, first ? took("off", "right") : WALK_MS + took("off", "right")],
    ] as const;
    for (const [at, ms] of walks) {
      expect(at - opened).toBeGreaterThanOrEqual(ms);
      expect(at - opened).toBeLessThan(ms + FRAME);
    }
    opened = undefined;
    left = Infinity;
    if (++choices === 2) {
      return;
    }
  }
  expect(choices).toBe(2);
});

test("everyone who waited is out of the picture when the result comes", () => {
  for (const when of [3000, 14_000, 21_000]) {
    const things = createThings(model, "4-3", MINIMARKET);
    const upset = upsetAt("clock", when);
    const last = played(FRAME, "4-3", 0, Infinity, { pick: "turns", upset }).find(
      ({ shift, moments, now }) => hudOf(shift, moments, now, false).resultDue,
    )!;
    const here = standing(model, things(layout, last.shift, last.moments, last.now, false));
    for (const one of here.filter(({ name }) => name !== "Tala" && name !== "Nenek")) {
      expect(outside(one), `${one.name} at ${one.x} ${one.y}, closed at ${when}`).toBe(true);
    }
  }
});

test.each(["4-1", "4-2"] as const)(
  "the one queue of %s walks into nobody either",
  (stage) => {
    for (const quit of [Infinity, 9000]) {
      const things = createThings(model, stage, MINIMARKET);
      const base = layoutFor(640, 360, 2, (STAGES[stage] as Stage).waiting);
      for (const { shift, moments, now } of played(40, stage, 0, quit)) {
        const all = standing(model, things(base, shift, moments, now, false));
        for (const [i, one] of all.entries()) {
          for (const other of all.slice(i + 1)) {
            const own = [one.name, other.name].every((n) => n === "Tala" || n === "Nenek");
            if (!own) {
              expect(
                Math.hypot(one.x - other.x, one.y - other.y),
                `${one.name} and ${other.name} at ${now}`,
              ).toBeGreaterThan(room(one.name, other.name));
            }
          }
        }
      }
    }
  },
  60_000,
);

describe.each(PLACES)(
  "what a customer of $name takes home",
  ({ place, model: look, stages, holds }) => {
    const its = viewsOf(look, place);
    test.each(SIZES)("is over the table all the way out at %i x %i", (width, height) => {
      const page = layoutOf(place, look, width, height);
      const part = (name: string) => partOf(look, name);
      for (const stage of stages) {
        const things = createThings(look, stage, place, holds);
        let checked = 0;
        for (const { shift, moments, now } of played(100, stage)) {
          const { departure } = moments;
          // From when it is in the hand.
          if (!departure?.served || now - departure.at < 700) {
            continue;
          }
          const drawn = things(page, shift, moments, now, false);
          const view = through(cameraAt(its, shift, moments, now, false), page);
          const name = place.looks[customerAt(stage, shift.seed, departure.index).regular]!;
          const one = standing(look, drawn).find((person) => person.name === name);
          if (!one || view([one.x, 0.9, -one.y]).x < 0) {
            continue;
          }
          const edge = view([one.x, place.table!.up, -place.table!.y]).y;
          const at = `${name} of ${stage} at ${now}`;
          expect(wholeFace(look, view, name, one.rows).bottom, `the face of ${at}`).toBeLessThan(
            edge,
          );
          // Ibu's bag goes into her basket, as everywhere.
          const near = (thing: string) =>
            drawn
              .filter(
                ({ part: of, rows }) =>
                  of === part(thing) && Math.hypot(rows[3]! - one.x, -rows[11]! - one.y) < 0.9,
              )
              .map(({ rows }) =>
                boxOf(cornersOf(look, thing).map(({ at: p }) => view(pointOn(rows, 0, p)))),
              );
          const bags = name === "Ibu" ? [] : near("Bag");
          const boxes = place.boxes ? near("Kotak") : [];
          if (bags.length + boxes.length === 0) {
            continue;
          }
          const whole = bags.some(({ bottom }) => bottom < edge);
          const half = boxes.some(({ top, bottom }) => (top + bottom) / 2 < edge);
          expect(whole || half, `the goods of ${at}`).toBe(true);
          checked++;
        }
        expect(checked).toBeGreaterThan(0);
      }
    });
  },
);

test.each(STAGE_IDS)("a pause holds %s, and reduced motion moves nobody", (stage) => {
  const things = createThings(model, stage, MINIMARKET);
  const pictures = new Map<string, string>();
  let i = 0;
  for (const { shift, moments, now } of played(50, stage)) {
    if (i++ % 40 === 0) {
      const at = () => things(layout, shift, moments, now, false);
      expect(at()).toEqual(at());
      const camera = () => cameraAt(views, shift, moments, now, false);
      expect(camera()).toEqual(camera());
    }
    expect(Object.values(views)).toContain(cameraAt(views, shift, moments, now, true));
    const still = things(layout, shift, moments, now, true);
    expect(still.every(({ mood }) => mood !== "blink")).toBe(true);
    // Between two things that happen, the same picture. With two queues the next one steps up a
    // while after one gave up.
    if (!shift.queues) {
      const { departure, closedAt, payingAt, takenAt, arrivedAt } = moments;
      const since = [departure?.at, closedAt, payingAt, takenAt, arrivedAt, moments.helpAt];
      const state = JSON.stringify([
        shift.index,
        shift.customer.phase,
        shift.customer.misses,
        shift.customer.changeMisses,
        ...since.map((at) => (at === undefined ? -1 : Math.min(5, Math.floor((now - at) / 100)))),
      ]);
      if (since.every((at) => at === undefined || now - at > 3000)) {
        const picture = JSON.stringify(still.map(({ rows }) => [...rows]));
        expect(pictures.get(state) ?? picture, state).toBe(picture);
        pictures.set(state, picture);
      }
    }
  }
});

test("4-4 is the evening before a holiday, and its results keep it without the sign", () => {
  const has = (drawn: ReadonlyArray<{ part: unknown }>, name: string) =>
    drawn.some(({ part }) => part === partOf(model, name));
  for (const stage of STAGE_IDS) {
    const holiday = stage === "4-4";
    const things = createThings(model, stage, MINIMARKET);
    const [first] = played(50, stage);
    const drawn = things(layout, first!.shift, first!.moments, 0, false);
    expect(["View_Evening", "Flags", "Libur"].map((name) => has(drawn, name))).toEqual([
      holiday,
      holiday,
      holiday,
    ]);
    expect(has(drawn, "View_Day")).toBe(!holiday);
    expect(has(drawn, "Shutter")).toBe(false);
    expect(duskOf(MINIMARKET, stage)).toBe(holiday ? 0.5 : 0);
    const shop = { place: MINIMARKET, stage, served: 2 };
    for (const backdrop of ["cheer", "closing"] as const) {
      const behind = backdropThings(model, backdrop, 9, false, shop);
      expect(has(behind, "Flags")).toBe(holiday);
      expect(has(behind, "Libur")).toBe(false);
      expect(has(behind, "Shutter")).toBe(backdrop === "closing");
      const evening = holiday || backdrop === "closing";
      expect(has(behind, "View_Evening")).toBe(evening);
      expect(has(behind, "View_Day")).toBe(!evening);
    }
  }
  expect(duskAt("cheer", 0, false, 0.5)).toBe(0.5);
  expect(duskAt("closing", 0, false, 0.5)).toBe(0.5);
  expect(duskAt("closing", 9, false, 0.5)).toBe(1);
});
