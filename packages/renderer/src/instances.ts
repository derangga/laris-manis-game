import type { Region } from "./atlas";
import type { Sprite, Tile } from "./sprite";

// x, y, scaleX, scaleY, rotation, width, height, pivotX, pivotY, u0, v0, u1, v1, r, g, b, a
export const FLOATS = 17;

export function regionOf(regions: ReadonlyMap<Tile, Region>, sprite: Sprite): Region {
  const found = regions.get(sprite.tile);
  if (!found) {
    throw new Error("A sprite uses a tile that is in no atlas");
  }
  return found;
}

export function writeInstances(
  data: Float32Array,
  sprites: ReadonlyArray<Sprite>,
  regions: ReadonlyMap<Tile, Region>,
): void {
  let at = 0;
  for (const sprite of sprites) {
    const region = regionOf(regions, sprite);
    const tint = sprite.tint;
    data[at++] = sprite.x;
    data[at++] = sprite.y;
    data[at++] = sprite.scaleX ?? 1;
    data[at++] = sprite.scaleY ?? 1;
    data[at++] = sprite.rotation ?? 0;
    data[at++] = region.width;
    data[at++] = region.height;
    data[at++] = region.pivotX;
    data[at++] = region.pivotY;
    data[at++] = region.u0;
    data[at++] = region.v0;
    data[at++] = region.u1;
    data[at++] = region.v1;
    data[at++] = tint?.[0] ?? 1;
    data[at++] = tint?.[1] ?? 1;
    data[at++] = tint?.[2] ?? 1;
    data[at++] = tint?.[3] ?? 1;
  }
}
