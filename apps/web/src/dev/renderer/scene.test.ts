import type { Sprite } from "@laris/renderer/sprite";
import { expect, test } from "bun:test";
import { customers, customerTiles } from "./customers";
import { createScene, itemSlots, layoutOf, sceneTiles, viewSize } from "./scene";

test.each([
  [640, 360, 408, false],
  [844, 390, 612, true],
] as const)("at %i x %i the ten items fit on the counter", (w, h, sceneWidth, wide) => {
  const layout = layoutOf(viewSize(w, h));
  expect(layout).toEqual({ width: sceneWidth, height: h, wide });
  const slots = itemSlots(layout);
  expect(slots).toHaveLength(10);
  for (const [i, a] of slots.entries()) {
    expect(Math.min(a.width, a.height)).toBeGreaterThanOrEqual(48);
    expect(a.x).toBeGreaterThanOrEqual(0);
    expect(a.x + a.width).toBeLessThanOrEqual(layout.width);
    expect(a.y).toBeGreaterThanOrEqual(h - 150);
    expect(a.y + a.height).toBeLessThanOrEqual(h);
    for (const b of slots.slice(i + 1)) {
      expect(
        a.x + a.width <= b.x ||
          b.x + b.width <= a.x ||
          a.y + a.height <= b.y ||
          b.y + b.height <= a.y,
      ).toBe(true);
    }
  }
});

// The coin is the only 30 x 20 tile.
const coinsOf = (sprites: ReadonlyArray<Sprite>) =>
  sprites.filter(({ tile }) => tile.box[2] === 30);

test("some coin is always hopping, and lies still with reduced motion", () => {
  const scene = createScene(viewSize(640, 360));
  const heights = (time: number, still: boolean) =>
    coinsOf(scene.frame(time, still)).map(({ y }) => y);
  const rest = heights(0, true);
  const highest = rest.map(() => 0);
  for (let time = 1200; time < 2400; time += 20) {
    const now = heights(time, false);
    expect(now).not.toEqual(rest);
    now.forEach((y, i) => (highest[i] = Math.max(highest[i]!, rest[i]! - y)));
    expect(heights(time, true)).toEqual(rest);
  }
  expect(highest.map(Math.round)).toEqual([0, 0, 0, 0, 0, 0, 0, 46, 46, 46]);
});

test.each([640, 720, 736, 737, 738, 740, 780, 800, 844])(
  "on a screen %i wide no coin covers an item or leaves the scene",
  (screen) => {
    for (const h of [360, 375, 390]) {
      const view = viewSize(screen, h);
      const layout = layoutOf(view);
      const slots = itemSlots(layout);
      const scene = createScene(view);
      // Every 20ms through one round of hops.
      const coins = Array.from({ length: 60 }, (_, i) => coinsOf(scene.frame(i * 20))).flat();
      expect(coins).toHaveLength(600);
      for (const slot of slots) {
        expect(Math.min(slot.width, slot.height)).toBeGreaterThanOrEqual(48);
        expect(slot.x + slot.width).toBeLessThanOrEqual(layout.width);
      }
      for (const { x, y } of coins) {
        expect(x - 15).toBeGreaterThanOrEqual(0);
        expect(x + 15).toBeLessThanOrEqual(layout.width);
        expect(y - 10).toBeGreaterThanOrEqual(view.height - 150);
        expect(y + 10).toBeLessThanOrEqual(view.height);
        for (const slot of slots) {
          const apart =
            x + 15 <= slot.x ||
            x - 15 >= slot.x + slot.width ||
            y + 10 <= slot.y ||
            y - 10 >= slot.y + slot.height;
          expect(apart).toBe(true);
        }
      }
    }
  },
);

test("a tablet draws the 640 layout larger", () => {
  expect(viewSize(1024, 768)).toEqual({ width: 640, height: 480 });
  const size = (width: number, height: number) =>
    customers(0, layoutOf({ width, height })).front[0]!.scaleY;
  expect(size(640, 480)).toBe(size(640, 360));
});

test("every sprite's tile is in the atlas", () => {
  const tiles = new Set([...sceneTiles, ...customerTiles]);
  for (const sprite of createScene(viewSize(640, 360)).frame(0)) {
    expect(tiles.has(sprite.tile)).toBe(true);
  }
});

test("a tapped item is marked, up for 0.12s, and stays marked in a new view", () => {
  const taps = new Map<number, number>();
  const view = viewSize(640, 360);
  const scene = createScene(view, taps);
  const rest = scene.targets[2]!;
  const drawn = (of: typeof scene, time: number) =>
    of.frame(time).find(({ tile }) => tile === rest.tile)!;
  scene.tap(2, 1000, false);
  expect(drawn(scene, 1119).y).toBe(rest.y - 5);
  expect(drawn(scene, 1120).y).toBe(rest.y);
  expect(drawn(createScene(view, taps), 2000).tint).toBeDefined();
  scene.tap(2, 3000, true);
  expect(drawn(scene, 3000).y).toBe(rest.y);
});
