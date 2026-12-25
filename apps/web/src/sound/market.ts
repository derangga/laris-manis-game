// World 2: Market. Only the market's set imports it, so none of this is in the first download.
import { addSounds, mix, tone } from "./effects";
import { buildSamples } from "./zzfx";

addSounds(
  {
    // The wood runs, stops against its end, and three loose coins settle.
    drawer: () => {
      // oxfmt-ignore
      const slide = buildSamples(0.16, 0, 700, 0.04, 0.08, 0.07, 1, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -1800);
      const knock = buildSamples(0.3, 0, 520, 0.002, 0.01, 0.08, 1, 1.5);
      return mix(
        [0, slide],
        [0.17, knock],
        [0.2, tone(2489, 0, 0.09, 0.12)],
        [0.25, tone(3322, 0, 0.08, 0.08)],
        [0.31, tone(2794, 0, 0.11, 0.09)],
      );
    },
  },
  {
    // With ibu, kid and bapak, eight in one queue: far enough apart with the variation.
    kakek: 0.66,
    ojek: 0.87,
    koki: 0.97,
    tante: 1.23,
    adik: 1.6,
    // The coin of each value: lower for a larger one, by more than the variation.
    1: 1.27,
    2: 1.14,
    5: 1,
    10: 0.9,
    20: 0.81,
  },
);
