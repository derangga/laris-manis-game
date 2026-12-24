// The two approved phones. Every screen of the game is one of them, scaled as a whole.
export const NARROW = { width: 640, height: 360 };
export const WIDE = { width: 844, height: 390 };
export const PANEL_WIDTH = 232;

export type Screen = ReturnType<typeof screenFor>;

// `width` and `height` are of the whole screen in CSS pixels.
export function screenFor(width: number, height: number) {
  const fit = (base: typeof NARROW) => Math.min(width / base.width, height / base.height);
  // Wide when the narrow layout would get a scene more than 505px wide (rules: Layout).
  const wide = width / fit(NARROW) - PANEL_WIDTH > 505;
  const base = wide ? WIDE : NARROW;
  const scale = fit(base);
  // The screen in design units. It is larger than `base` on one axis.
  const view = { width: width / scale, height: height / scale };
  return {
    wide,
    base,
    scale,
    view,
    // Where `base` starts when it is centered in a wider screen.
    stageLeft: (view.width - base.width) / 2,
    // Spare height goes to the sky, and up to 20 of it to the counter (rules: Tablet).
    lift: Math.min(20, view.height - base.height),
  };
}
