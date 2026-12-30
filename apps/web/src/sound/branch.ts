// World 6: the branches. Only their set imports it, so none of this is in the first download. Its
// queue has the people of every earlier world, and its till scans and has a belt.
import "./hypermarket";
import { addSounds, mix, tone } from "./effects";
import { buildSamples } from "./zzfx";

// A round horn: two overtones under the note, and no sharp start.
const horn = (frequency: number, sustain: number) =>
  mix(
    [0, tone(frequency, sustain, 0.12, 0.2, 0.05)],
    [0, tone(frequency * 2, sustain, 0.1, 0.09, 0.06)],
    [0, tone(frequency * 3, sustain, 0.08, 0.04, 0.07)],
  );

addSounds(
  {
    // Air through cloth: noise behind a low-pass that swells and dies away.
    // oxfmt-ignore
    cloth: () => buildSamples(0.26, 0, 500, 0.11, 0.04, 0.2, 0, 1, -0.6, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -1400),
    // Paper that rips in quick bits, then a small bell.
    ticket: () => {
      // oxfmt-ignore
      const tear = buildSamples(0.2, 0, 1500, 0.015, 0.1, 0.04, 0, 1, 6, 0, 0, 0, 0.018, 3, 0, 0, 0, 1, 0, 0.8, 900);
      return mix([0, tear], [0.19, tone(2349, 0.01, 0.24, 0.2)], [0.19, tone(5920, 0, 0.14, 0.04)]);
    },
    // F, then A: the bus sets off.
    bus: () => mix([0, horn(349, 0.18)], [0.4, horn(440, 0.32)]),
  },
  // Apart from each other and from the older ones who queue beside them. Bos Cilik is the smallest.
  { dalang: 0.71, selancar: 0.98, syal: 1.14, konten: 1.3, cilik: 2.35 },
);
