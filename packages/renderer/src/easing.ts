// Each takes and returns 0 to 1.

// Close to the design's cubic-bezier(.23, 1, .32, 1).
export const fastStart = (t: number) => 1 - (1 - t) ** 5;

export const inOut = (t: number) => t * t * (3 - 2 * t);
