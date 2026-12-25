// World 3: Bakery. Only the bakery's set imports it, so none of this is in the first download.
import { addSounds, mix, rustle, tone } from "./effects";
import { buildSamples } from "./zzfx";

addSounds(
  {
    tray: () => mix([0, tone(196, 0.01, 0.09, 0.22)], [0, rustle(500, 0.05)]),
    // Hiss above a high-pass and two ringing partials, all level in pitch so it never says "wrong".
    slide: () => {
      // oxfmt-ignore
      const hiss = buildSamples(0.17, 0, 3000, 0.05, 0.08, 0.08, 0, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 1800);
      return mix(
        [0, hiss],
        [0, tone(2349, 0.08, 0.1, 0.11, 0.04)],
        [0, tone(3729, 0.08, 0.1, 0.07, 0.04)],
      );
    },
    box: () =>
      mix(
        [0, rustle(800, 0.05)],
        [0.05, rustle(1100, 0.04)],
        [0.12, tone(523, 0.04, 0.28, 0.26, 0.015)],
        [0.12, tone(1047, 0, 0.2, 0.05, 0.015)],
      ),
    // The rate raises the thump too, so it starts low.
    tier: () =>
      mix(
        [0, tone(130, 0.02, 0.1, 0.2)],
        // A phone speaker hardly plays 130 Hz, so this overtone carries the thump there.
        [0, tone(390, 0.02, 0.08, 0.18)],
        [0, rustle(300, 0.05)],
        [0.1, tone(784, 0.02, 0.32, 0.2)],
        [0.1, tone(1568, 0, 0.2, 0.06)],
      ),
  },
  { pos: 0.67, pengantin: 0.86, kribo: 0.96, guru: 1.18, mempelai: 1.285 },
);
