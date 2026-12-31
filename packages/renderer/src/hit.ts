type Target = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

// Returns the index of the front target under the point, or -1. `targets` are in draw order.
// `smallest` is the least width and height a target answers to, in design units.
export function hit(
  targets: ReadonlyArray<Target>,
  x: number,
  y: number,
  smallest: number,
): number {
  return targets.findLastIndex(
    (target) =>
      Math.abs(x - target.x - target.width / 2) <= Math.max(target.width, smallest) / 2 &&
      Math.abs(y - target.y - target.height / 2) <= Math.max(target.height, smallest) / 2,
  );
}
