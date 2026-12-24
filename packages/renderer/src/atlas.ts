import type { Tile } from "./sprite";

export const PADDING = 2;

type Size = { readonly width: number; readonly height: number };
type Place = { readonly x: number; readonly y: number };

export type Region = {
  readonly atlas: number;
  readonly width: number;
  readonly height: number;
  readonly pivotX: number;
  readonly pivotY: number;
  readonly u0: number;
  readonly v0: number;
  readonly u1: number;
  readonly v1: number;
};

// Shelf packing, tallest first. Sizes are whole pixels.
export function packAtlas(sizes: ReadonlyArray<Size>) {
  const width = Math.max(1024, ...sizes.map((size) => size.width + PADDING * 2));
  const places: Array<Place> = [];
  let x = PADDING;
  let y = PADDING;
  let shelf = 0;
  const tallestFirst = [...sizes.entries()].sort(([, a], [, b]) => b.height - a.height);
  for (const [index, size] of tallestFirst) {
    if (x + size.width + PADDING > width) {
      x = PADDING;
      y += shelf + PADDING;
      shelf = 0;
    }
    places[index] = { x, y };
    x += size.width + PADDING;
    shelf = Math.max(shelf, size.height);
  }
  return { width, height: y + shelf + PADDING, places };
}

export function region(atlas: number, tile: Tile, pixels: Place & Size, sheet: Size): Region {
  const [left, top, width, height] = tile.box;
  // Half a pixel inside the edge, so a scaled sprite never samples the padding.
  return {
    atlas,
    width,
    height,
    pivotX: tile.pivot[0] - left,
    pivotY: tile.pivot[1] - top,
    u0: (pixels.x + 0.5) / sheet.width,
    v0: (pixels.y + 0.5) / sheet.height,
    u1: (pixels.x + pixels.width - 0.5) / sheet.width,
    v1: (pixels.y + pixels.height - 0.5) / sheet.height,
  };
}
