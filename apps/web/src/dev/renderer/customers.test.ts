import { expect, test } from "bun:test";
import type { Sprite } from "@laris/renderer/sprite";
import { createCustomers, customerTiles, CYCLE_SECONDS, STEPS } from "./customers";
import { layoutOf, viewSize } from "./scene";

const small = layoutOf(viewSize(640, 360));
const wide = layoutOf(viewSize(844, 390));
const FRAME = 1000 / 60;

// The body tile is 132 x 96 and the eyes 46 x 16.
const of = (sprites: ReadonlyArray<Sprite>, width: number) =>
  sprites.filter(({ tile }) => tile.box[2] === width);
const copy = ({ behind, front }: { behind: ReadonlyArray<Sprite>; front: ReadonlyArray<Sprite> }) =>
  [...behind, ...front].map((sprite) => ({ ...sprite }));

// The left and right edge of a sprite, with the waving forearm at its widest swing.
function edges({ tile, x, scaleX = 1, scaleY = 1, rotation = 0 }: Sprite) {
  const [left, top, width, height] = tile.box;
  const angle = tile.box[2] === 39 ? (12 * Math.PI) / 180 : rotation;
  const xs = [left, left + width].flatMap((u) =>
    [top, top + height].map(
      (v) =>
        x +
        (u - tile.pivot[0]) * scaleX * Math.cos(angle) -
        (v - tile.pivot[1]) * scaleY * Math.sin(angle),
    ),
  );
  return [Math.min(...xs), Math.max(...xs)] as const;
}

test.each([
  [small, 408],
  [layoutOf(viewSize(800, 360)), 568],
  [wide, 612],
])("over two loops nothing jumps at %o", (layout, sceneWidth) => {
  const customers = createCustomers(() => false);
  let last = new Map<Sprite, Sprite>();
  // Only the customer at the counter has arms.
  let arms: Array<Sprite> = [];
  let swaps = 0;
  for (let time = 0; time < CYCLE_SECONDS * 3 * 1000; time += FRAME) {
    const { behind, front } = customers(time, layout);
    const now = new Map([...behind, ...front].map((sprite) => [sprite, { ...sprite }]));
    for (const [key, sprite] of now) {
      expect(customerTiles).toContain(sprite.tile);
      const before = last.get(key);
      if (!before) {
        continue;
      }
      if (before.x < 0 && sprite.x > sceneWidth) {
        swaps++;
        // The one who left is wholly off screen, and so is the newcomer it turns into.
        for (const gone of [before, ...arms]) {
          expect(edges(gone)[1]).toBeLessThanOrEqual(0);
        }
        expect(edges(sprite)[0]).toBeGreaterThanOrEqual(sceneWidth);
        continue;
      }
      // The longest slide is one waiting place to the counter, under 360 in 0.6s with a fast start.
      expect(Math.hypot(sprite.x - before.x, sprite.y - before.y)).toBeLessThan((360 * 5) / 36);
      // The wave: 19 degrees in 0.35s, at most 1.5 times its average speed.
      expect(Math.abs((sprite.rotation ?? 0) - (before.rotation ?? 0))).toBeLessThan(0.03);
      // The blink: 0.9 in 0.115s. Scales below 1 here are sizes, so compare as a part of it.
      expect(Math.abs(sprite.scaleY! - before.scaleY!)).toBeLessThan(0.15);
    }
    last = now;
    arms = front.map((sprite) => ({ ...sprite }));
  }
  expect(swaps).toBeGreaterThan(0);
});

test("no two customers breathe or blink in step", () => {
  const customers = createCustomers(() => false);
  let together = 0;
  let blinks = 0;
  // The first step of the script, where nobody moves.
  for (let time = 0; time < 2000; time += FRAME) {
    const { behind } = customers(time, small);
    const breaths = of(behind, 132).map((body) => body.scaleY! / Math.abs(body.scaleX!));
    const breathing = new Set(breaths.map((breath) => breath.toFixed(4)));
    if (breathing.size < 3) {
      together++;
    }
    const shut = of(behind, 46).filter((eyes) => eyes.scaleY! < Math.abs(eyes.scaleX!) * 0.9);
    blinks = Math.max(blinks, shut.length);
  }
  expect(together).toBeLessThan(10);
  expect(blinks).toBeLessThanOrEqual(1);
});

test("with reduced motion everything stands still inside a pose", () => {
  const customers = createCustomers(() => true);
  // One moment early and late in each step of the script.
  let start = 0;
  for (const { seconds } of STEPS) {
    const early = copy(customers((start + 0.01) * 1000, small));
    for (let tenth = 1; tenth < 10; tenth++) {
      expect(copy(customers((start + (seconds * tenth) / 10) * 1000, small))).toEqual(early);
    }
    start += seconds;
  }
});

test("switching reduced motion in a wave stops and restarts the arm", () => {
  let still = false;
  const customers = createCustomers(() => still);
  const forearm = (time: number) => of(customers(time, small).front, 39)[0]!.rotation;
  expect(forearm(6000)).not.toBe(0);
  still = true;
  expect(forearm(6100)).toBe(0);
  expect(forearm(6200)).toBe(0);
  still = false;
  expect(forearm(6300)).not.toBe(0);
});

test("after a long gap everyone stands where the script says", () => {
  const away = createCustomers(() => false);
  away(1000, small);
  const fresh = createCustomers(() => false);
  for (const time of [125_000, 125_016]) {
    expect(copy(away(time, small))).toEqual(copy(fresh(time, small)));
  }
});
