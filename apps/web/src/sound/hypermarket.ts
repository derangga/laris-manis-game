// World 5: Hypermarket. Only the hypermarket's set imports it, so none of this is in the first
// download. Its queue has the people of the minimarket, and its till scans and has a belt.
import "./minimarket";
import { addSounds, mix, rustle, tone } from "./effects";
import { buildSamples } from "./zzfx";

addSounds(
  {
    // A paper pop, then a small bell, higher than the one of money.
    free: () =>
      mix(
        [0, rustle(900, 0.04)],
        [0, buildSamples(0.24, 0, 330, 0.004, 0.01, 0.05, 0, 1, 6)],
        [0.07, tone(2093, 0.01, 0.3, 0.2)],
        [0.07, tone(5274, 0, 0.16, 0.04)],
      ),
    // D, F sharp, A, as before a word from a shop speaker.
    speaker: () =>
      mix(
        ...[587, 740, 880].map((f, i): [number, Float32Array] => [
          i * 0.12,
          tone(f, 0.04, 0.16, 0.23, 0.025),
        ]),
      ),
    // Knocks on wood that go up and grow from soft, so it never starts with a bang.
    rush: () =>
      mix(
        ...[392, 440, 494, 523, 587, 659, 784, 880].map((f, i): [number, Float32Array] => [
          i * 0.045,
          buildSamples(0.1 + i * 0.025, 0, f, 0.004, 0.008, 0.055, 1, 1.5),
        ]),
      ),
    // A phone speaker hardly plays the low note, so the two above it carry the thump there.
    heavy: () =>
      mix(
        [0, tone(98, 0.02, 0.2, 0.09, 0.012)],
        [0, tone(247, 0.02, 0.16, 0.22, 0.012)],
        [0, tone(370, 0.01, 0.1, 0.11, 0.012)],
        [0, rustle(350, 0.06)],
      ),
  },
  { kupon: 1.47, kembar: 1.75, gamer: 0.68, kuat: 1.34, piyama: 0.6 },
  { kembar: 1.34 },
);
