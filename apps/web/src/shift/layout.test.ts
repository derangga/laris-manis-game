import { describe, expect, test } from "bun:test";
import { layoutFor, PANEL_WIDTH, SMALLEST } from "./layout";

const SIZES = [
  [640, 360],
  [844, 390],
  [667, 331],
  [932, 430],
  [740, 360],
  [800, 360],
  // Tablets.
  [1024, 768],
  [1180, 820],
] as const;

describe("layoutFor", () => {
  test("is the approved layout at both approved sizes", () => {
    const narrow = layoutFor(640, 360, 3);
    expect(narrow).toMatchObject({ wide: false, scale: 1, scene: 408 });
    expect(narrow.items.map(({ x, width }) => [x, width])).toEqual([
      [4, 86],
      [96, 86],
      [188, 86],
    ]);
    expect(layoutFor(844, 390, 3)).toMatchObject({ wide: true, scale: 1, scene: 612 });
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

  test("gives a tablet the narrow layout, with more sky", () => {
    const tablet = layoutFor(1024, 768, 3);
    expect(tablet).toMatchObject({ wide: false, scale: 1.6 });
    expect(tablet.view).toEqual({ width: 640, height: 480 });
  });

  test.each(SIZES)("fits five items at %i x %i", (w, h) => {
    const { scene, scale, items, meter } = layoutFor(w, h, 5);
    for (const [i, item] of items.entries()) {
      expect(item.width * scale).toBeGreaterThanOrEqual(SMALLEST);
      expect(item.x + item.width).toBeLessThanOrEqual(items[i + 1]?.x ?? scene);
    }
    expect(meter.x).toBeGreaterThan(0);
  });

  test("leaves one waiting behind a wedding cake on a small phone, two on a wide one", () => {
    const [small, wide] = [layoutFor(640, 360, 2, 2, true), layoutFor(844, 390, 2, 2, true)];
    expect([small.behind, wide.behind]).toEqual([1, 2]);
    expect(wide.bubble.y).toBe(56);
  });

  test.each(SIZES)("lifts the bubble over a crowd of four on a wide phone, at %i x %i", (w, h) => {
    const { wide, bubble } = layoutFor(w, h, 2, 4);
    const two = layoutFor(w, h, 2).bubble;
    expect(two.y - bubble.y).toBe(wide ? 44 : 0);
  });

  test.each(SIZES)("keeps everything on screen and big enough to tap at %i x %i", (w, h) => {
    for (const count of [2, 3, 5]) {
      const { view, scale, scene, items, money } = layoutFor(w, h, count);
      expect(view.width - PANEL_WIDTH).toBe(scene);
      for (const rect of [...items, money]) {
        expect(rect.width * scale).toBeGreaterThanOrEqual(SMALLEST);
        expect(rect.height * scale).toBeGreaterThanOrEqual(SMALLEST);
        expect(rect.x).toBeGreaterThanOrEqual(0);
        expect(rect.y).toBeGreaterThanOrEqual(0);
        expect(rect.x + rect.width).toBeLessThanOrEqual(scene);
        expect(rect.y + rect.height).toBeLessThanOrEqual(view.height);
      }
    }
  });

  test.each(SIZES)("gives Nenek's bubble room at %i x %i", (w, h) => {
    const { hint, wide, view } = layoutFor(w, h, 5);
    // Ten narrow blocks, their number and the bubble's edges need 130.
    expect(hint.maxWidth).toBeGreaterThanOrEqual(130);
    // Below the clock, or beside her.
    if (wide) {
      expect(view.height - hint.bottom!).toBeGreaterThan(0);
    } else {
      expect(hint.top).toBeGreaterThanOrEqual(60);
    }
  });
});
