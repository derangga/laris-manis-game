// Each takes and returns 0 to 1.

// Close to the design's cubic-bezier(.23, 1, .32, 1).
export const fastStart = (t: number) => 1 - (1 - t) ** 5;

export const inOut = (t: number) => t * t * (3 - 2 * t);

// 0 up to 1 and back down once per whole number, for a movement that repeats.
export const thereAndBack = (t: number) => 1 - Math.abs(2 * (t - Math.floor(t)) - 1);
