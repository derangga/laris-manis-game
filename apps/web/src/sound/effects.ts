import type { Look, Regular } from "@laris/game/customer";
import { present } from "../present";
import { buildSamples, SAMPLE_RATE } from "./zzfx";

// oxfmt-ignore
export const EFFECT_IDS = [
  "tap", "key", "price", "right", "again", "nenek", "bag", "money", "coin",
  "hello", "bye", "leave", "meow", "count", "close", "star", "gold", "fail", "badge",
  "tray", "slide", "box", "tier",
] as const;
export type EffectId = (typeof EFFECT_IDS)[number] | Later;
// Added by the set of their world with addSounds, so they are not in the first download.
type Later = "drawer";
type LaterVoice = Exclude<Look, Regular>;

type Speaker = Look | "pos" | "guru" | "kribo" | "mempelai" | "pengantin";

// Who speaks for hello and bye, the star or cake tier from 0 to 2, or the count from 0 to 3 (go).
export type Variant = Speaker | number;

const VARIATION = 0.04;

// oxfmt-ignore
const VARIES: ReadonlySet<EffectId> = new Set(["tap", "key", "price", "nenek", "bag", "coin", "hello", "bye", "meow", "tray", "slide"] as const);

// Far enough apart that the variation never makes one customer sound like another.
// oxfmt-ignore
const VOICES: Record<Exclude<Speaker, LaterVoice>, number> & Partial<Record<LaterVoice | number, number>> = {
  ibu: 1.08, kid: 1.4, bapak: 0.76,
  pos: 0.67, pengantin: 0.86, kribo: 0.96, guru: 1.18, mempelai: 1.285,
};
// C, E, G.
const CHIME_STEPS = [1, 1.26, 1.5];

const isSpeaker = (variant: Variant): variant is Speaker => typeof variant === "string";

// No variant sounds as star, tier or count 0.
function pitchOf(id: EffectId, variant: Variant = 0) {
  if (isSpeaker(variant)) {
    return id === "hello" || id === "bye" ? (VOICES[variant] ?? 1) : 1;
  }
  // The pitch of each value comes with the market.
  if (id === "coin") {
    return VOICES[variant] ?? 1;
  }
  if (id === "star" || id === "tier") {
    return CHIME_STEPS[variant] ?? 1;
  }
  return id === "count" && variant === 3 ? 1.5 : 1;
}

export function playbackRate(id: EffectId, variant?: Variant, random = Math.random()) {
  return pitchOf(id, variant) * (VARIES.has(id) ? 1 + (random * 2 - 1) * VARIATION : 1);
}

// ZzFX order: volume, randomness, frequency, attack, sustain, release, shape, shapeCurve, slide,
// deltaSlide, pitchJump, pitchJumpTime, repeatTime, noise, modulation, bitCrush, delay,
// sustainVolume, decay, tremolo, filter. Randomness stays 0 so a render is repeatable.
const RENDER: Record<Exclude<EffectId, Later>, () => Float32Array> &
  Partial<Record<Later, () => Float32Array>> = {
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
      [0, buildSamples(0.25, 0, 1568, 0.003, 0.01, 0.28)],
      [0, buildSamples(0.08, 0, 4186, 0.003, 0, 0.15)],
    );
    return mix([0, paper], [0.13, bell]);
  },
  nenek: () => mix([0, babble(250, 0.2)], [0.13, babble(300, -0.2)], [0.26, babble(230, 0.1)]),
  bag: () => mix([0, rustle(700, 0.06)], [0.09, rustle(950, 0.04)], [0.17, rustle(600, 0.1)]),
  coin: () =>
    mix(
      [0, tone(2093, 0, 0.12, 0.2)],
      [0.05, tone(2637, 0, 0.2, 0.24)],
      [0.05, tone(3951, 0, 0.1, 0.06)],
    ),
  hello: () => mix([0, babble(392, 0.2)], [0.13, babble(330, -0.3)]),
  bye: () => mix([0, babble(330, 0.6)], [0.13, babble(440, 0.8)]),
  // oxfmt-ignore
  leave: () => buildSamples(0.32, 0, 220, 0.04, 0.12, 0.18, 1, 0.6, -0.15, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -450),
  // The pitch goes up, then comes down.
  // oxfmt-ignore
  meow: () => buildSamples(0.3, 0, 600, 0.05, 0.08, 0.12, 1, 0.5, 6, -60, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -1100),
  count: () =>
    mix([0, buildSamples(0.45, 0, 294, 0.002, 0.01, 0.09, 1, 1.5)], [0, tone(1175, 0, 0.04, 0.08)]),
  close: () =>
    mix(
      [0, tone(1319, 0.02, 0.43, 0.2)],
      [0, tone(2637, 0, 0.25, 0.05)],
      [0, tone(3550, 0, 0.18, 0.04)],
    ),
  star: () => mix([0, tone(1047, 0.05, 0.35, 0.28)], [0, tone(2093, 0, 0.2, 0.08)]),
  gold: () =>
    mix(
      ...[1047, 1319, 1568, 2093, 2637].map((f, i): Part => [i * 0.07, tone(f, 0.02, 0.4, 0.17)]),
    ),
  fail: () => {
    // Slats of the shutter, each one a little later than the last, then an F major seventh.
    const slats = [0, 0.09, 0.19, 0.3, 0.42, 0.55, 0.69].map((at): Part => [at, rustle(220, 0.09)]);
    const chord = [349, 440, 523, 659].map((f): Part => [0.85, tone(f, 0.3, 0.8, 0.09, 0.15)]);
    return mix(...slats, ...chord);
  },
  badge: () => {
    // C E G E, G, then a long C.
    const tune: Array<[at: number, frequency: number]> = [
      [0, 523],
      [0.2, 659],
      [0.4, 784],
      [0.6, 659],
      [0.8, 784],
      [1.1, 1047],
    ];
    return mix(
      ...tune.map(([at, f]): Part => [at, tone(f, 0.05, at > 1 ? 0.8 : 0.3, 0.27)]),
      ...tune.map(([at, f]): Part => [at, tone(f * 4, 0, 0.08, 0.04)]),
      [1.1, tone(659, 0.05, 0.8, 0.12)],
    );
  },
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
};

// Throws for a sound that was not added, and play() then stays silent.
export const renderEffect = (id: EffectId) => present(RENDER[id], id)();

export function addSounds(recipes: Partial<typeof RENDER>, voices: Partial<typeof VOICES>) {
  Object.assign(RENDER, recipes);
  Object.assign(VOICES, voices);
}

// A plain sine note.
export function tone(
  frequency: number,
  sustain: number,
  release: number,
  volume: number,
  attack = 0.005,
) {
  return buildSamples(volume, 0, frequency, attack, sustain, release);
}

// One syllable: a triangle wave behind a low-pass, so it sounds like a mouth and says no word.
function babble(frequency: number, slide: number) {
  // oxfmt-ignore
  return buildSamples(0.31, 0, frequency, 0.02, 0.04, 0.06, 1, 0.5, slide, 0, 0, 0, 0, 0, 0, 0, 0, 1, 0, 0, -800);
}

function rustle(frequency: number, release: number) {
  // oxfmt-ignore
  return buildSamples(0.3, 0, frequency, 0.01, 0.02, release, 0, 1, 0, 0, 0, 0, 0, 3, 0, 0, 0, 1, 0, 0, -1200);
}

type Part = [at: number, samples: Float32Array];

const offset = (at: number) => Math.round(at * SAMPLE_RATE);

export function mix(...parts: Array<Part>) {
  const length = Math.max(...parts.map(([at, samples]) => offset(at) + samples.length));
  const out = new Float32Array(length);
  for (const [at, samples] of parts) {
    const start = offset(at);
    samples.forEach((sample, i) => (out[start + i] = present(out[start + i], "a sample") + sample));
  }
  return out;
}
