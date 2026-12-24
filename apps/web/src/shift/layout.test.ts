import { describe, expect, test } from "bun:test";
import { layoutFor, PANEL_WIDTH, QUEUE_SIZE, SMALLEST } from "./layout";

const SIZES = [
  [640, 360],
  [844, 390],
  [667, 331],
  [932, 430],
  [740, 360],
  [800, 360],
] as const;

describe("layoutFor", () => {
  test("is the approved layout at both approved sizes", () => {
    const narrow = layoutFor(640, 360, 3);
    expect(narrow).toMatchObject({ wide: false, scale: 1, scene: 408, counter: 0 });
    expect(narrow.front).toBeCloseTo(124.8);
    expect(narrow.items.map(({ x, width }) => [x, width])).toEqual([
      [4, 86],
      [96, 86],
      [188, 86],
    ]);
    const wide = layoutFor(844, 390, 3);
    expect(wide).toMatchObject({ wide: true, scale: 1, scene: 612 });
    expect(wide.front).toBeCloseTo(148.8);
  });

  test("scales an approved layout as a whole for other sizes", () => {
    const small = layoutFor(667, 331, 3);
    expect(small.wide).toBe(false);
    expect(small.scale).toBeCloseTo(331 / 360);
    const large = layoutFor(932, 430, 3);
    expect(large.wide).toBe(true);
    expect(large.scale).toBeCloseTo(430 / 390);
    for (const width of [740, 800]) {
      expect(layoutFor(width, 360, 3)).toMatchObject({ wide: true });
    }
  });

  test("gives a tablet the narrow layout, with more sky and at most 20 more counter", () => {
    const tablet = layoutFor(1024, 768, 3);
    expect(tablet).toMatchObject({ wide: false, scale: 1.6, counter: 20 });
    expect(tablet.view).toEqual({ width: 640, height: 480 });
  });

  test.each(SIZES)("fits five items and the queue at %i x %i", (w, h) => {
    const { scene, scale, items, bag, queue, feet, front, meter } = layoutFor(w, h, 5);
    for (const [i, item] of items.entries()) {
      expect(item.width * scale).toBeGreaterThanOrEqual(SMALLEST);
      expect(item.x + item.width).toBeLessThanOrEqual(items[i + 1]?.x ?? bag.waiting.x);
    }
    // Behind and to the right of the served customer, and on screen.
    const half = (front * QUEUE_SIZE) / 2;
    expect(queue[0] - half).toBeGreaterThan(feet.x + front / 2);
    expect(queue[1]).toBeGreaterThan(queue[0]);
    // The mockup lets the last one touch the right post.
    expect(queue[1] + half).toBeLessThanOrEqual(scene + 2);
    expect(meter.x).toBeGreaterThan(0);
  });

  test.each(SIZES)("keeps everything on screen and big enough to tap at %i x %i", (w, h) => {
    for (const count of [2, 3, 5]) {
      const { view, scale, scene, items, money, oyen } = layoutFor(w, h, count);
      expect(view.width - PANEL_WIDTH).toBe(scene);
      for (const rect of [...items, money]) {
        expect(rect.width * scale).toBeGreaterThanOrEqual(SMALLEST);
        expect(rect.height * scale).toBeGreaterThanOrEqual(SMALLEST);
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.x + rect.width).toBeLessThanOrEqual(scene);
        expect(rect.y + rect.height).toBeLessThanOrEqual(view.height);
      }
      expect(oyen.x + oyen.width).toBeLessThanOrEqual(scene);
    }
  });
});
