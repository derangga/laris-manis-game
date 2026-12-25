// World 4: Minimarket. Only the minimarket's set imports it, so none of this is in the first download.
// Its queue has people of the market and the bakery, and pays with their coins and drawer.
import "./bakery";
import "./market";
import { addSounds, mix, tone } from "./effects";
import { buildSamples } from "./zzfx";

addSounds(
  {
    // A child hears it more than any other sound here: a sine, with a soft start.
    scan: () => tone(988, 0.04, 0.09, 0.26, 0.015),
    // The same beep, lower. Only deltaSlide, so the pitch starts level and ends going up.
    nofind: () => buildSamples(0.26, 0, 740, 0.015, 0.09, 0.1, 0, 1, 0, 14),
    // A soft rumble with four rollers. Not lower, or a phone speaker hardly plays it.
    belt: () => {
      // oxfmt-ignore
      const rumble = buildSamples(0.27, 0, 320, 0.08, 0.2, 0.14, 0, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -900);
      const rollers = [0.03, 0.12, 0.21, 0.3].map((at): [number, Float32Array] => [
        at,
        tone(349, 0.01, 0.07, 0.12, 0.015),
      ]);
      return mix([0, rumble], ...rollers);
    },
    // Wood along wood, and a light stop.
    shelf: () => {
      // oxfmt-ignore
      const slide = buildSamples(0.2, 0, 800, 0.05, 0.08, 0.07, 1, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -1500);
      return mix([0, slide], [0.17, buildSamples(0.22, 0, 440, 0.003, 0.01, 0.07, 1, 1.5)]);
    },
  },
  // Outside every voice of the earlier worlds: no gap between those is wide enough.
  { satpam: 0.55, koper: 0.6, pantai: 1.75, lari: 1.91, dino: 2.09 },
);
