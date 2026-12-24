import type { Shape, Tile } from "@laris/renderer/sprite";

export function ellipse(x: number, y: number, rx: number, ry: number): string {
  const arc = `a${rx} ${ry} 0 1 0`;
  return `M${x - rx} ${y}${arc} ${2 * rx} 0${arc} ${-2 * rx} 0Z`;
}

export function rect(x: number, y: number, width: number, height: number): string {
  return `M${x} ${y}h${width}v${height}h${-width}Z`;
}

export const tile = (
  box: Tile["box"],
  pivot: Tile["pivot"],
  shapes: ReadonlyArray<Shape>,
): Tile => ({
  box,
  pivot,
  shapes,
});
