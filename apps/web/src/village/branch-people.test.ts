// The five customers of World 6: their bodies, the notes that they hold and the ways that they walk
// in the shop of a branch.
import { describe, expect, test } from "bun:test";
import { notesOf } from "@laris/game/customer";
import { money } from "@laris/game/money";
import type { Shift } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Camera } from "@laris/renderer/3d/camera";
import { compose, multiplyTurns, turnAround } from "@laris/renderer/3d/math";
import type { Vec3 } from "@laris/renderer/3d/math";
import { OFFSETS, STRIDE } from "@laris/renderer/look3/model";
import { pointOn, rowsOf } from "@laris/renderer/look3/moves";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { layoutFor } from "../shift/layout";
import type { Layout } from "../shift/layout";
import { waitingNow } from "../shift/people";
import { cameraAt, viewsOf } from "./camera";
import { facing, partOf, sized } from "./figures";
import { BRANCH } from "./branch-place";
import { villageLayout } from "./layout";
import { apartBoxes, bodyAt, boneOf, boxOf, cornersOf, standing } from "./measure";
import { behind, crossed, readChain } from "./models";
import { COUNTER } from "./places";
import type { Place } from "./places";
import { played } from "./played";
import type { Played } from "./played";
import { createThings } from "./things";

const model = await readChain(
  "village",
  "market-people",
  "bakery-people",
  "minimarket-people",
  "hypermarket-people",
  "branch-people",
  "bandung",
);
const FIVE = ["Syal", "Dalang", "Selancar", "Konten", "Cilik"];
// Who has something in the hand that does not pay.
const CARRIES = ["Konten", "Cilik"];
const PLACE: Place = BRANCH;
const wearing = (name: (look: number) => string): Place => ({
  ...PLACE,
  looks: Object.fromEntries(Object.keys(PLACE.looks).map((look, i) => [look, name(i)])),
});

const [width, height] = [640, 360];
const views = viewsOf(model, PLACE);
const CHILDREN = await behind(model);
// It has both children, for the corners of whoever is drawn.
const [, [, both]] = CHILDREN;
const layoutOf = (waiting = 2) => villageLayout(layoutFor(width, height, 2, waiting), model, PLACE);
const through = (camera: Camera, layout: Layout) => {
  const size = { width: layout.scene, height: layout.view.height };
  const matrix = viewProjection(camera, size);
  return (point: Vec3) => project(matrix, point, size);
};

const corners = new Map<string, ReturnType<typeof cornersOf>>();
const cornersFor = (name: string) => {
  const known = corners.get(name) ?? cornersOf(both, name);
  corners.set(name, known);
  return known;
};

describe("the bodies", () => {
  const standingUp = (name: string) => {
    const rows = bodyAt(model, name, [0, 0], 0);
    return cornersFor(name).map(({ at, bone }) => pointOn(rows, bone, at));
  };

  test.each(FIVE)("%s is of the chain, light enough, and all of it is within reach", (name) => {
    expect(model.people.get(name)!.part.count / 3).toBeLessThanOrEqual(4500);
    const at = standingUp(name);
    for (const [x, y, z] of at) {
      // Konten's phone and the foot of its stick reach the furthest.
      expect(Math.abs(x)).toBeLessThan(0.8);
      expect(y).toBeGreaterThan(-0.01);
      expect(y).toBeLessThan(1.65);
      expect(Math.abs(z)).toBeLessThan(0.45);
    }
    expect(Math.min(...at.map(([, y]) => y))).toBeLessThan(0.03);
  });

  test("Bos Cilik is the smallest, on the same floor", () => {
    const head = (name: string) => {
      const bone = boneOf(model, "head");
      return pointOn(bodyAt(model, name, [0, 0], 0), bone, model.bones[bone]!.head)[1];
    };
    expect(model.people.get("Cilik")!.scale).toBe(0.86);
    for (const name of FIVE.slice(0, -1)) {
      expect(head("Cilik"), name).toBeLessThan(head(name) - 0.1);
    }
  });
});

// The first moment with the money held out, and the first with it on the counter.
function moneyFrames(): readonly [held: Played, lies: Played] {
  let held: Played | undefined;
  for (const frame of played(100, "6-1")) {
    const { shift, moments, now } = frame;
    const step = moments.stepOf?.(shift, moments, now);
    if (shift.customer.phase === "paying" && now - (moments.payingAt ?? now) > 500) {
      held ??= frame;
    }
    if (held && step === "take" && now - (moments.takenAt ?? now) > 400) {
      return [held, frame];
    }
  }
  throw new Error("Never came");
}
const [held, lies] = moneyFrames();

function pay(name: string, value: number, { shift, moments, now }: Played, world = model) {
  const page = layoutOf(waitingNow(shift));
  const paid: Shift = { ...shift, customer: { ...shift.customer, payment: money(value) } };
  const things = createThings(
    world,
    "6-1",
    wearing(() => name),
  );
  const drawn = things(page, paid, moments, now, false);
  const view = through(cameraAt(views, paid, moments, now, false), page);
  const notes = drawn.filter((one) =>
    ["Uang50", "Uang100"].some((note) => one.part === partOf(world, note)),
  );
  return { page, drawn, view, notes };
}

// The queue wears the same body here, so the nearest to the station is the one who pays.
function payer(drawn: ReadonlyArray<Drawn3>) {
  const [x, y] = PLACE.station.at;
  const away = (one: { x: number; y: number }) => Math.hypot(one.x - x, one.y - y);
  const customers = standing(model, drawn).filter((one) => !["Tala", "Nenek"].includes(one.name));
  return customers.toSorted((a, b) => away(a) - away(b))[0]!;
}

// Kuat has the only larger hands.
const PAYERS = [...FIVE, "Ibu", "Kuat"];
// One note of 100 up to four of them and the 50.
const PAYMENTS = [100, 150, 250, 350, 450, 500];

// Where a point of a bent body is from a joint, as the body stands at rest.
function atRest(rows: Float32Array, joint: string, [x, y, z]: Vec3): Vec3 {
  const bone = boneOf(model, joint);
  const [hx, hy, hz] = model.bones[bone]!.head;
  const origin = pointOn(rows, bone, [hx, hy, hz]);
  const along = (to: Vec3) => {
    const way = pointOn(rows, bone, to).map((n, i) => n - origin[i]!);
    const long = way.reduce((sum, n) => sum + n * n, 0);
    return way.reduce((sum, n, i) => sum + n * ([x, y, z][i]! - origin[i]!), 0) / long;
  };
  return [along([hx + 1, hy, hz]), along([hx, hy + 1, hz]), along([hx, hy, hz + 1])];
}
const middleOf = ({ rows }: Drawn3): Vec3 => [rows[3]!, rows[7]!, rows[11]!];
// The end of a note that the hand holds, 10 cm back along it.
const pinchedOf = ({ rows }: Drawn3) => pointOn(rows, 0, [-0.1, 0, 0]);
// From one long side of a note to that of another, in radians.
const between = (a: Drawn3, b: Drawn3) => {
  const [one, other] = [a, b].map(({ rows }) => [rows[0]!, rows[4]!, rows[8]!]) as [
    Array<number>,
    Array<number>,
  ];
  const dot = one.reduce((sum, n, i) => sum + n * other[i]!, 0);
  return Math.acos(dot / Math.hypot(...one) / Math.hypot(...other));
};

describe.each(PAYERS)("the money of %s", (name) => {
  test.each([250, 350, 450, 500])("every note of %i is pinched, in a fan no wider", (value) => {
    const fromWrist = (amount: number) => {
      const { drawn, notes } = pay(name, amount, held);
      const hand = boneOf(model, "hand.L");
      const wrist = pointOn(payer(drawn).rows, hand, model.bones[hand]!.head);
      const away = notes.map((note) => Math.hypot(...pinchedOf(note).map((n, i) => n - wrist[i]!)));
      return { away, notes };
    };
    const [, second] = fromWrist(150).away;
    const { away, notes } = fromWrist(value);
    expect(Math.max(...away)).toBeLessThan(second! + 0.001);
    // As wide as 1.8 fans of two, with whatever number of notes.
    expect(between(notes[0]!, notes.at(-1)!)).toBeCloseTo(1.8 * 0.45, 3);
  });

  test.each(
    crossed(
      CHILDREN,
      PAYMENTS.map((value) => [value] as const),
    ),
  )("behind %s %i stays in the picture and off every face", (_, value, world) => {
    for (const frame of [held, lies]) {
      const { page, drawn, view, notes } = pay(name, value, frame, world);
      expect(notes.map(({ part }) => part)).toEqual(
        notesOf(money(value)).map((note) => partOf(world, `Uang${note}`)),
      );
      const faces = standing(world, drawn).map((one) =>
        boxOf(
          cornersFor(one.name)
            .filter(({ face }) => face)
            .map(({ at, bone }) => view(pointOn(one.rows, bone, at))),
        ),
      );
      for (const { rows } of notes) {
        const note = boxOf(cornersFor("Uang100").map(({ at }) => view(pointOn(rows, 0, at))));
        expect(note.left).toBeGreaterThan(0);
        expect(note.right).toBeLessThan(page.scene);
        expect(note.top).toBeGreaterThan(0);
        expect(note.bottom).toBeLessThan(page.view.height);
        for (const face of faces) {
          // Off the picture nobody sees it.
          expect(face.right <= 0 || apartBoxes(note, face)).toBe(true);
        }
      }
    }
  });

  test.each(PAYMENTS)("the thumb is before the first note of %i", (value) => {
    const { drawn, notes } = pay(name, value, held);
    const [first, ...rest] = notes;
    const data = new DataView(model.vertices);
    const hand = boneOf(model, "hand.L");
    const wrist = model.bones[hand]!.head;
    const body = payer(drawn).rows;
    const { rows } = first!;
    const axis = (column: number) => [0, 4, 8].map((row) => rows[row + column]!);
    // From the middle of the first note: along it, up it, and out of its front.
    const onNote = (place: ReadonlyArray<number>) =>
      [0, 1, 2].map((column) => {
        const way = axis(column);
        const long = way.reduce((sum, one) => sum + one * one, 0);
        return way.reduce((sum, one, i) => sum + one * (place[i]! - rows[i * 4 + 3]!), 0) / long;
      });

    const { part } = model.people.get(name)!;
    // A larger hand, a longer thumb and longer fingers.
    const size = PLACE.hands?.[name] ?? 1;
    let thumb = false;
    for (const corner of model.indices.subarray(part.first, part.first + part.count)) {
      const at = corner * STRIDE;
      if (data.getUint8(at + OFFSETS.bones) !== hand || data.getUint8(at + OFFSETS.weights) < 200) {
        continue;
      }
      const [x = 0, y = 0, z = 0] = [0, 4, 8].map((start) => data.getFloat32(at + start, true));
      const [along = 0, up = 0, out = 0] = onNote(pointOn(body, hand, [x, y, z]));
      thumb ||= out > 0.0065 && Math.abs(along) < 0.1 * size && Math.abs(up) < 0.056 * size;
      // The thumb is short, so whatever is 7 cm from the wrist is a finger.
      if (Math.hypot(x - wrist[0], y - wrist[1]) > 0.07 * size) {
        expect(out).toBeLessThan(-0.0055);
      }
    }
    expect(thumb).toBe(true);
    // Each one behind the one before.
    const depths = rest.map((note) => onNote([3, 7, 11].map((i) => note.rows[i]!))[2]!);
    for (const [i, depth] of depths.entries()) {
      expect(depth).toBeLessThan(depths[i - 1] ?? 0);
    }
  });
});

// The pinched end and the middle of each note from the wrist, at rest: one note, or the second of a
// fan of two. As the hand held them before it could hold more.
const HELD_AS_BEFORE = {
  Syal: [
    [0.0157, -0.0232, 0.0455, 0.0718, -0.106, 0.0455],
    [0.0737, 0.0161, 0.0375, 0.1602, -0.0341, 0.0375],
  ],
  Kuat: [
    [0.0588, -0.0868, 0.0728, 0.1149, -0.1696, 0.0728],
    [0.1167, -0.0475, 0.0648, 0.2033, -0.0977, 0.0648],
  ],
};

test.each([50, 100, 150, 200])("a payment of %i is drawn as before", (value) => {
  for (const name of ["Syal", "Kuat"] as const) {
    const { drawn, notes } = pay(name, value, held);
    const { rows } = payer(drawn);
    const places = notes.map((note) =>
      [pinchedOf(note), middleOf(note)].flatMap((point) => atRest(rows, "hand.L", [...point])),
    );
    const before = HELD_AS_BEFORE[name].slice(0, notes.length);
    expect(places.length).toBe(value > 100 ? 2 : 1);
    for (const [i, numbers] of places.entries()) {
      for (const [j, n] of numbers.entries()) {
        expect(n, `note ${i}, ${j}`).toBeCloseTo(before[i]![j]!, 3);
      }
    }
  }
});

// Left and toward the front from the place of the first, the height over the counter, and the turn.
const PILE_OF_TWO = [
  [0, 0, 0.008, -8],
  [0.05, 0.24, 0.004, 6],
] as const;
const PILE_OF_FIVE = [
  [0, 0, 0.008, -8],
  [0.0225, 0.108, 0.0062, -1.7],
  [0.045, 0.216, 0.0044, 4.6],
  [0.0675, 0.324, 0.0026, 10.9],
  [0.09, 0.432, 0.0008, 17.2],
] as const;

test.each([
  [100, PILE_OF_TWO.slice(0, 1), 2.4],
  [200, PILE_OF_TWO, 2.1],
  [450, PILE_OF_FIVE, 2.1],
] as const)("the notes of %i lie as a fan on the counter", (value, pile, size) => {
  const [left, front] = PLACE.change!.note;
  const { notes } = pay("Syal", value, lies);
  expect(notes.length).toBe(pile.length);
  for (const [i, [aside, back, up, angle]] of pile.entries()) {
    const turn = multiplyTurns(facing(angle), turnAround([1, 0, 0], -Math.PI / 2));
    const at: Vec3 = [left - aside, COUNTER + up, -(front + back)];
    const wanted = rowsOf(compose(at, turn, sized(size)));
    for (const [j, n] of wanted.entries()) {
      expect(notes[i]!.rows[j], `note ${i}, ${j}`).toBeCloseTo(n, 4);
    }
  }
});

test("the money of Bos Cilik is over the counter, at its button", () => {
  const { page, drawn, view, notes } = pay("Cilik", 100, held);
  const { rows } = notes[0]!;
  const at: Vec3 = [rows[3]!, rows[7]!, rows[11]!];
  expect(at[1]).toBeGreaterThan(COUNTER);
  const { x, y } = view(at);
  expect(x).toBeGreaterThan(page.money.x);
  expect(x).toBeLessThan(page.money.x + page.money.width);
  expect(y).toBeGreaterThan(page.money.y);
  expect(y).toBeLessThan(page.money.y + page.money.height);
  // His hand is on it.
  const hand = boneOf(model, "hand.L");
  const cilik = payer(drawn);
  expect(cilik.name).toBe("Cilik");
  const wrist = pointOn(cilik.rows, hand, model.bones[hand]!.head);
  // A child's wrist is just about as high as the counter, and the fingers are over it.
  expect(wrist[1]).toBeGreaterThan(COUNTER - 0.02);
  expect(Math.hypot(...wrist.map((one, i) => one - at[i]!))).toBeLessThan(0.2);
});

// A frame of the game, with the shop closing at `upset`.
function frames(stage: StageId, ahead: 0 | 1, quit: number, upset?: number) {
  let done = upset === undefined;
  const close = (shift: Shift, now: number): Shift => {
    if (done || now < upset! || shift.clock.kind !== "running") {
      return shift;
    }
    done = true;
    return { ...shift, clock: { ...shift.clock, endsAt: now } };
  };
  return played(50, stage, ahead, quit, { pick: 0, upset: close });
}

describe.each([
  ["all five", wearing((i) => FIVE[i % FIVE.length]!)],
  // The widest, so that the board is next to each of them.
  ["only Selancar", wearing(() => "Selancar")],
] as const)("with %s", (_, place) => {
  test.each(["6-1", "6-2", "6-3"] as const)(
    "in %s nobody walks into another",
    (stage) => {
      const layout = layoutOf();
      const view = through(views.work, layout);
      // Past the edge of the picture, with a little of the body to spare.
      const outside = ({ x, y }: { x: number; y: number }) => {
        const { x: across } = view([x, 0.9, -y]);
        return across < -12 || across > layout.scene + 12;
      };
      const runs: ReadonlyArray<readonly [ahead: 0 | 1, quit: number, upset?: number]> = [
        [0, Infinity],
        [1, Infinity],
        [0, 9000],
        [0, Infinity, 12_000],
        [0, Infinity, 25_000],
      ];
      const seen = new Set<string>();
      for (const [ahead, quit, upset] of runs) {
        const things = createThings(model, stage, place);
        for (const { shift, moments, now } of frames(stage, ahead, quit, upset)) {
          const all = standing(model, things(layout, shift, moments, now, false));
          for (const [i, one] of all.entries()) {
            seen.add(one.name);
            for (const other of all.slice(i + 1)) {
              const ours =
                ["Tala", "Nenek"].includes(one.name) && ["Tala", "Nenek"].includes(other.name);
              if (!ours && !(outside(one) && outside(other))) {
                // The board needs more room.
                const board = [one.name, other.name].includes("Selancar");
                const room = board ? 0.7 : 0.55;
                expect(
                  Math.hypot(one.x - other.x, one.y - other.y),
                  `${one.name} and ${other.name}, ${ahead} ${quit} ${upset} at ${now}`,
                ).toBeGreaterThan(room);
              }
            }
          }
        }
      }
      expect(seen).toContain("Selancar");
    },
    60_000,
  );
});

test.each(FIVE)("%s waves, with the empty hand if the other one carries", (name) => {
  const things = createThings(
    model,
    "6-1",
    wearing(() => name),
  );
  const { scale } = model.people.get(name)!;
  const highest = { "hand.L": 0, "hand.R": 0 };
  // Those who wait go home as the shop closes, and wave.
  for (const { shift, moments, now } of frames("6-1", 0, Infinity, 12_000)) {
    if (moments.closedAt === undefined) {
      continue;
    }
    const [station] = PLACE.station.at;
    for (const one of standing(model, things(layoutOf(), shift, moments, now, false))) {
      // In the queue, on the near side of the counter.
      if (one.name === name && one.x < station - 0.8 && one.y > 0) {
        for (const side of ["hand.L", "hand.R"] as const) {
          const bone = boneOf(model, side);
          const [, y] = pointOn(one.rows, bone, model.bones[bone]!.head);
          highest[side] = Math.max(highest[side], y / scale);
        }
      }
    }
  }
  const [waves, rests] = CARRIES.includes(name)
    ? (["hand.L", "hand.R"] as const)
    : (["hand.R", "hand.L"] as const);
  expect(highest[waves]).toBeGreaterThan(0.75);
  expect(highest[rests]).toBeLessThan(0.65);
});

test.each(CARRIES)("%s waves with the left arm, and the rest is as if they did not", (name) => {
  const draw = () =>
    createThings(
      model,
      "6-1",
      wearing(() => name),
    );
  // The same shift twice, and in one of them the shop closes.
  const [closing, open] = [draw(), draw()];
  const stays = frames("6-1", 0, Infinity);
  const others = model.bones.flatMap(({ name: bone }, i) =>
    ["upper_arm.L", "forearm.L", "hand.L"].includes(bone) ? [] : [i],
  );
  let waved = 0;
  for (const { shift, moments, now } of frames("6-1", 0, Infinity, 12_000)) {
    const still = stays.next().value!;
    if (moments.closedAt === undefined || now > 13_000) {
      continue;
    }
    const before = standing(model, open(layoutOf(), still.shift, still.moments, now, false));
    for (const one of standing(model, closing(layoutOf(), shift, moments, now, false))) {
      const same = before.find((other) => other.x === one.x && other.y === one.y);
      const bone = boneOf(model, "hand.L");
      const up =
        pointOn(one.rows, bone, model.bones[bone]!.head)[1] / model.people.get(name)!.scale;
      // Standing in the queue, as one who still walks has other legs.
      const stands = PLACE.queue.some(({ at: [x, y] }) => Math.hypot(one.x - x, one.y - y) < 0.001);
      if (one.name === name && stands && same && up > 0.75) {
        waved++;
        for (const i of others) {
          const rows = (all: Float32Array) => [...all.subarray(i * 12, i * 12 + 12)];
          for (const [j, n] of rows(one.rows).entries()) {
            expect(n, model.bones[i]!.name).toBeCloseTo(rows(same.rows)[j]!, 4);
          }
        }
      }
    }
  }
  expect(waved).toBeGreaterThan(0);
});

// Where the table hides nothing, one who leaves waves. A carrier with the bag has no hand for it.
test.each(["Syal", ...CARRIES])(
  "%s goes off with the bag, and only an empty hand waves",
  (name) => {
    const things = createThings(model, "6-1", { ...wearing(() => name), table: undefined });
    const { scale } = model.people.get(name)!;
    const highest = { "hand.L": 0, "hand.R": 0 };
    for (const { shift, moments, now } of frames("6-1", 0, Infinity)) {
      const { departure } = moments;
      // Past the change, and still at the station.
      if (!departure?.served || now - departure.at < 1000 || now - departure.at > departure.hold) {
        continue;
      }
      const one = payer(things(layoutOf(), shift, moments, now, false));
      for (const side of ["hand.L", "hand.R"] as const) {
        const bone = boneOf(model, side);
        const [, y] = pointOn(one.rows, bone, model.bones[bone]!.head);
        highest[side] = Math.max(highest[side], y / scale);
      }
    }
    expect(highest["hand.L"]).toBeGreaterThan(0.4);
    expect(highest["hand.L"]).toBeLessThan(0.7);
    if (CARRIES.includes(name)) {
      expect(highest["hand.R"]).toBeLessThan(0.65);
    } else {
      expect(highest["hand.R"]).toBeGreaterThan(0.75);
    }
  },
);

// What reaches out to the side of those who carry stays off every head but their own.
test("nothing that is carried comes near another head", () => {
  const head = boneOf(model, "head");
  const [hx, hy, hz] = model.bones[head]!.head;
  const reaching = new Map(
    CARRIES.map((name) => [
      name,
      cornersFor(name).filter(({ at: [x, , z] }) => Math.hypot(x, z) > 0.4),
    ]),
  );
  const layout = layoutOf();
  let least = Infinity;
  for (const [ahead, quit, upset] of [
    [0, Infinity],
    [1, Infinity],
    [0, 9000],
    [0, Infinity, 25_000],
  ] as const) {
    const things = createThings(
      model,
      "6-1",
      wearing((i) => FIVE[i % FIVE.length]!),
    );
    for (const { shift, moments, now } of frames("6-1", ahead, quit, upset)) {
      const all = standing(model, things(layout, shift, moments, now, false));
      const heads = all.map((one) => pointOn(one.rows, head, [hx, hy + 0.17, hz]));
      for (const [i, one] of all.entries()) {
        for (const { at, bone } of reaching.get(one.name) ?? []) {
          const point = pointOn(one.rows, bone, at);
          for (const [j, middle] of heads.entries()) {
            if (j !== i) {
              least = Math.min(least, Math.hypot(...point.map((n, k) => n - middle[k]!)));
            }
          }
        }
      }
    }
  }
  // Something was compared.
  expect(least).toBeLessThan(5);
  // A head is about this far around its middle.
  expect(least).toBeGreaterThan(0.25);
}, 60_000);

// The shop's own things: the shelf on the left, the back wall and the counter.
test("nobody walks into the shelf, the wall or the counter", () => {
  for (const quit of [Infinity, 9000]) {
    const things = createThings(
      model,
      "6-1",
      wearing(() => "Syal"),
    );
    for (const { shift, moments, now } of frames("6-1", 0, quit, 25_000)) {
      for (const { name, x, y } of standing(
        model,
        things(layoutOf(), shift, moments, now, false),
      )) {
        if (name === "Tala" || name === "Nenek") {
          continue;
        }
        const where = `${name} at ${x.toFixed(2)}, ${y.toFixed(2)}`;
        expect(y, where).toBeLessThan(2.8);
        // Half a body from the shelf, which fills the corner at the back left.
        expect(x < -3.62 + 0.3 && x > -5.05 - 0.3 && y > 2.66 - 0.3, where).toBe(false);
        // The counter is right of the station, from its front edge to its back.
        expect(x > -1.45 && y > -0.33 && y < 0.45, where).toBe(false);
      }
    }
  }
});
