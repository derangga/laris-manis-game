import { packAtlas, region, type Region } from "./atlas";
import type { Tile } from "./sprite";

export function paintAtlas(atlas: number, tiles: readonly Tile[], pixelRatio: number) {
  const sizes = tiles.map((tile) => ({
    width: Math.ceil(tile.box[2] * pixelRatio),
    height: Math.ceil(tile.box[3] * pixelRatio),
  }));
  const sheet = packAtlas(sizes);
  const canvas = document.createElement("canvas");
  canvas.width = sheet.width;
  canvas.height = sheet.height;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("No 2D canvas to paint the atlas on");
  const regions = new Map<Tile, Region>();
  for (const [index, tile] of tiles.entries()) {
    const pixels = { ...sizes[index]!, ...sheet.places[index]! };
    const [left, top, width, height] = tile.box;
    context.save();
    context.translate(pixels.x, pixels.y);
    context.scale(pixels.width / width, pixels.height / height);
    context.translate(-left, -top);
    context.beginPath();
    context.rect(left, top, width, height);
    context.clip();
    for (const shape of tile.shapes) {
      context.fillStyle = shape.fill;
      context.fill(new Path2D(shape.d));
    }
    context.restore();
    regions.set(tile, region(atlas, tile, pixels, sheet));
  }
  return { canvas, regions };
}
