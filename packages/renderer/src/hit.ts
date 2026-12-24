import type { Sprite } from "./sprite";

// Returns the index of the front target under the point, or -1. `targets` are in draw order.
// `smallest` is the least width and height a target answers to, in design units.
export function hit(
  targets: ReadonlyArray<Sprite>,
  x: number,
  y: number,
  smallest: number,
): number {
  return targets.findLastIndex((sprite) => {
    const { box, pivot } = sprite.tile;
    const { scaleX = 1, scaleY = 1, rotation = 0 } = sprite;
    const c = Math.cos(rotation);
    const s = Math.sin(rotation);
    const dx = x - sprite.x;
    const dy = y - sprite.y;
    // The point in the sprite's own unturned frame, where the box is centred as below.
    const offX = c * dx + s * dy - (box[0] + box[2] / 2 - pivot[0]) * scaleX;
    const offY = c * dy - s * dx - (box[1] + box[3] / 2 - pivot[1]) * scaleY;
    return (
      Math.abs(offX) <= Math.max(box[2] * Math.abs(scaleX), smallest) / 2 &&
      Math.abs(offY) <= Math.max(box[3] * Math.abs(scaleY), smallest) / 2
    );
  });
}
