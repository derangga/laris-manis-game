// What the animals of a map say as they hop. Only the moving maps and the dev page import it, so none
// of this is in the first download.
import { addSounds, mix } from "./effects";
import { buildSamples } from "./zzfx";

// The "p": a very short puff of noise.
// oxfmt-ignore
const puff = () => buildSamples(0.4, 0, 500, 0.001, 0.004, 0.012, 0, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -1100);

// A note whose pitch jumps up and falls again, behind a low-pass. `wave`: 1 is a triangle, 2 a saw.
function call(
  volume: number,
  from: number,
  rise: number,
  fall: number,
  sustain: number,
  release: number,
  wave: number,
  lowPass: number,
) {
  // oxfmt-ignore
  return buildSamples(volume, 0, from, 0.004, sustain, release, wave, 1, rise, fall, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -lowPass);
}

addSounds(
  {
    // "Ptook": the p, then a saw from 450 Hz up to 900 and down.
    cluck: () => mix([0, puff()], [0.065, call(0.3, 450, 45, -1125, 0.035, 0.05, 2, 1500)]),
    // "Pip": higher and shorter.
    cheep: () => call(0.24, 2000, 90, -3400, 0.02, 0.05, 1, 3000),
  },
  {},
);
