import { expect, test } from "bun:test";
import { PADDING, packAtlas, region } from "./atlas";

test("tiles stay inside the atlas and apart by the padding", () => {
  const sizes = Array.from({ length: 60 }, (_, i) => ({
    width: 10 + ((i * 97) % 500),
    height: 10 + ((i * 53) % 300),
  }));
  sizes.push({ width: 2200, height: 40 });
  const atlas = packAtlas(sizes);
  const rects = sizes.map((size, i) => ({ ...size, ...atlas.places[i]! }));
  for (const [i, a] of rects.entries()) {
    expect(Math.min(a.x, a.y)).toBeGreaterThanOrEqual(PADDING);
    expect(a.x + a.width + PADDING).toBeLessThanOrEqual(atlas.width);
    expect(a.y + a.height + PADDING).toBeLessThanOrEqual(atlas.height);
    for (const b of rects.slice(i + 1)) {
      const apart =
        a.x + a.width + PADDING <= b.x ||
        b.x + b.width + PADDING <= a.x ||
        a.y + a.height + PADDING <= b.y ||
        b.y + b.height + PADDING <= a.y;
      expect(apart).toBe(true);
    }
  }
});

test("a region samples half a pixel inside its tile and measures the pivot from the box", () => {
  const tile = { box: [10, 20, 30, 40], pivot: [25, 60], shapes: [] } as const;
  const found = region(1, tile, { x: 2, y: 4, width: 60, height: 80 }, { width: 100, height: 200 });
  expect(found).toEqual({
    atlas: 1,
    width: 30,
    height: 40,
    pivotX: 15,
    pivotY: 40,
    u0: 0.025,
    v0: 0.0225,
    u1: 0.615,
    v1: 0.4175,
  });
});
