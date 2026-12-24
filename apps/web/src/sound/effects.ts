import { buildSamples, SAMPLE_RATE } from "./zzfx";

export const EFFECT_IDS = ["tap", "key", "price", "right", "again", "money"] as const;
export type EffectId = (typeof EFFECT_IDS)[number];

const VARIATION = 0.04;
export const SLOWEST_RATE = 1 - VARIATION;

const VARIES: ReadonlySet<EffectId> = new Set(["tap", "key", "price"]);

export function playbackRate(id: EffectId, random = Math.random()) {
  return VARIES.has(id) ? 1 + (random * 2 - 1) * VARIATION : 1;
}

// ZzFX order: volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide,
// deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay,
// sustainVolume, decay, tremolo, filter. Randomness stays 0 so a render is repeatable.
const RENDER: Record<EffectId, () => Float32Array> = {
  tap: () => buildSamples(0.5, 0, 420, 0.002, 0.005, 0.06, 1, 2, -3),
  key: () => buildSamples(0.35, 0, 680, 0.002, 0.003, 0.04, 1, 2, -4),
  price: () => buildSamples(0.4, 0, 620, 0.005, 0.02, 0.08, 0, 1, 10),
  // C5, then up to G5.
  right: () => buildSamples(0.35, 0, 523, 0.01, 0.12, 0.2, 0, 1, 0, 0, 261, 0.12),
  again: () => buildSamples(0.3, 0, 330, 0.05, 0.08, 0.22, 0, 1, 0.2),
  money: () => {
    // oxfmt-ignore
    const paper = buildSamples(0.12, 0, 900, 0.05, 0.03, 0.07, 0, 1, 2, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, 1200);
    const bell = mix(
      buildSamples(0.25, 0, 1568, 0.003, 0.01, 0.28),
      buildSamples(0.08, 0, 4186, 0.003, 0, 0.15),
      0,
    );
    return mix(paper, bell, 0.13);
  },
};

export const renderEffect = (id: EffectId) => RENDER[id]();

function mix(first: Float32Array, second: Float32Array, secondAt: number) {
  const offset = Math.round(secondAt * SAMPLE_RATE);
  const out = new Float32Array(Math.max(first.length, offset + second.length));
  out.set(first);
  second.forEach((sample, i) => (out[offset + i]! += sample));
  return out;
}
