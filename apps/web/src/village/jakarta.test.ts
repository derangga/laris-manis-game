// The sign of 6-4: which cloths hang, the sign behind a result, and the bubble under it.
import { expect, test } from "bun:test";
import { money } from "@laris/game/money";
import type { Shift } from "@laris/game/shift";
import { project, viewProjection } from "@laris/renderer/3d/camera";
import type { Drawn3 } from "@laris/renderer/look3/renderer";
import { layoutFor } from "../shift/layout";
import type { Moments } from "../shift/moments";
import { backdropThings } from "./backdrop";
import { BRANCH, JAKARTA } from "./branch-place";
import { viewsOf } from "./camera";
import { camerasOf, partOf } from "./figures";
import { villageLayout } from "./layout";
import { cornersOf } from "./measure";
import { readChain } from "./models";
import { played } from "./played";
import { createThings } from "./things";

const model = await readChain(
  "village",
  "market-people",
  "bakery-people",
  "minimarket-people",
  "hypermarket-people",
  "branch-people",
  "jakarta",
);
const layout = villageLayout(layoutFor(640, 360, 2, 2), model, JAKARTA);
const CLOTHS = ["Cloth_Laris", "Cloth_Manis", "Cloth_Jakarta"];
const has = (drawn: ReadonlyArray<Drawn3>, name: string) =>
  drawn.some(({ part }) => part === partOf(model, name));
const hanging = (drawn: ReadonlyArray<Drawn3>) => CLOTHS.filter((name) => has(drawn, name));
const rebuilt = (shift: Shift, moments: Moments, now: number, still: boolean) =>
  createThings(model, "6-4", JAKARTA)(layout, shift, moments, now, still);

test("the cloths follow from how many were served, whoever left and whatever was rebuilt", () => {
  const most = new Set<number>();
  for (const quit of [Infinity, 9000]) {
    for (const ahead of [0, 1] as const) {
      for (const { shift, moments, now } of played(100, "6-4", ahead, quit)) {
        const left = CLOTHS.slice(shift.served);
        // With reduced motion, at once.
        expect(hanging(rebuilt(shift, moments, now, true))).toEqual(left);
        // Without what the screen remembers of who left.
        const forgotten = { ...moments, departure: undefined };
        expect(hanging(rebuilt(shift, forgotten, now, false))).toEqual(left);
        most.add(shift.served);
      }
    }
  }
  expect([...most]).toEqual([0, 1, 2]);
  // More than these frames serve: after a third the sign stays whole.
  const { shift, moments, now } = played(100, "6-4").next().value!;
  for (const served of [3, 4, 5]) {
    expect(hanging(rebuilt({ ...shift, served }, moments, now, false))).toEqual([]);
  }
});

test("a cloth falls once, and one that is gone never comes back", () => {
  const draw = createThings(model, "6-4", JAKARTA);
  // How far down each was in the frame before. Gone is all the way.
  const before = [0, 0, 0];
  const falling = new Set<number>();
  for (const { shift, moments, now } of played(16, "6-4")) {
    const drawn = draw(layout, shift, moments, now, false);
    for (const [i, name] of CLOTHS.entries()) {
      const cloth = drawn.find(({ part }) => part === partOf(model, name));
      const down = cloth ? -cloth.rows[7]! : Infinity;
      expect(down, `${name} at ${now}`).toBeGreaterThanOrEqual(before[i]!);
      before[i] = down;
      if (cloth && down > 0) {
        falling.add(i);
      }
    }
  }
  // Two are served here, and each of their cloths was seen on its way.
  expect([...falling]).toEqual([0, 1]);
  expect(before).toEqual([Infinity, Infinity, 0]);
});

test("a cloth falls only for one who counts", () => {
  const { shift, moments, now } = played(100, "6-4").next().value!;
  const after = (misses: number, since: number) => {
    const customer = { ...shift.customer, misses, worstMisses: misses };
    const departure = {
      index: 0,
      at: now,
      hold: 0,
      served: true,
      total: money(100),
      changed: false,
      customer,
    };
    const one = { ...shift, served: 1 };
    return hanging(rebuilt(one, { ...moments, departure }, now + since, false));
  };
  expect(after(0, 100)).toEqual(CLOTHS);
  expect(after(0, 800)).toEqual(CLOTHS.slice(1));
  // Nenek gave the answer, so they do not count: nothing falls a second time.
  expect(after(3, 100)).toEqual(CLOTHS.slice(1));
});

test("behind a passed shift the whole name hangs, and behind a failed one no sign", () => {
  const behind = (backdrop: "cheer" | "closing", place = JAKARTA) => {
    const drawn = backdropThings(model, backdrop, 0, false, { place, stage: "6-4", served: 2 });
    return ["Sign_Counter", "Sign", ...CLOTHS].filter((name) => has(drawn, name));
  };
  expect(behind("cheer")).toEqual(["Sign_Counter"]);
  expect(behind("closing")).toEqual([]);
  expect(behind("cheer", BRANCH)).toEqual([]);
});

const SIZES = [
  [640, 360],
  [844, 390],
  [1024, 768],
] as const;

test.each(SIZES)("at %i x %i the customer speaks under the sign", (width, height) => {
  const base = layoutFor(width, height, 2, 2);
  const size = { width: base.scene, height: base.view.height };
  const { bubble, meter, change } = villageLayout(base, model, JAKARTA);
  const { at } = JAKARTA.station;
  // The board's lowest corner, and the side of the largest head, at its eyes.
  const seen = (camera: Parameters<typeof viewProjection>[0]) => {
    const matrix = viewProjection(camera, size);
    const board = cornersOf(model, "Sign").map((corner) => project(matrix, corner.at, size).y);
    return {
      under: Math.max(...board),
      face: project(matrix, [at[0] + 0.34, 1.13, -at[1]], size).x,
    };
  };
  const near = seen(viewsOf(model, JAKARTA).work);
  const far = seen(camerasOf(model).wide);
  for (const one of [bubble, change!.bubble]) {
    expect(one.y).toBeGreaterThanOrEqual(near.under);
    expect(one.bottom).toBeUndefined();
    // Beside the face, its tail 16 long.
    expect(one.x).toBeGreaterThan(near.face);
    expect(one.x).toBeLessThan(near.face + 16);
    expect(one.maxWidth).toBeGreaterThanOrEqual(120);
    expect(one.x + one.maxWidth).toBeLessThanOrEqual(base.scene);
    // For one who leaves, under the sign as it is from further away, the tail still to them.
    expect(one.goodbye!.y).toBeGreaterThanOrEqual(far.under);
    expect(one.goodbye!.x - far.face).toBeGreaterThan(0);
    expect(one.goodbye!.x - far.face).toBeLessThan(32);
  }
  // Two lines end over the patience bar.
  expect(meter.y).toBeGreaterThanOrEqual(bubble.y + 58);
});

test.each(SIZES)("at %i x %i the name of a new customer is on them", (width, height) => {
  const base = layoutFor(width, height, 2, 2);
  const size = { width: base.scene, height: base.view.height };
  for (const place of [BRANCH, JAKARTA]) {
    const { meter, name } = villageLayout(base, model, place);
    const [x, y] = place.station.at;
    const matrix = viewProjection(viewsOf(model, place).work, size);
    const chin = project(matrix, [x, 0.95, -y], size);
    const end = base.scene - name!.right;
    // It ends right of their middle and before the bar, under the face.
    expect(end).toBeGreaterThan(chin.x);
    expect(end).toBeLessThan(meter.x);
    expect(base.view.height - name!.bottom - 30).toBeGreaterThan(chin.y - 12);
  }
});
