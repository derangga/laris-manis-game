import { expect, test } from "bun:test";
import { EFFECT_IDS, playbackRate, renderEffect } from "./effects";
import type { EffectId } from "./effects";
import "./bakery";
import "./market";
import "./minimarket";
import { play, setEffects, setMusic } from "./sound";
import { SAMPLE_RATE } from "./zzfx";

const BAKERY = ["tray", "slide", "box", "tier"] as const;
const MINIMARKET = ["scan", "nofind", "belt", "shelf"] as const;
const RESULTS: ReadonlySet<EffectId> = new Set(["star", "gold", "fail", "badge"]);
// From the lowest voice to the highest.
const SPEAKERS = ["pos", "bapak", "pengantin", "kribo", "ibu", "guru", "mempelai", "kid"] as const;
const VARIANTS = [undefined, ...SPEAKERS, 0, 1, 2, 3] as const;

// The loudest 50 ms.
function loudness(samples: Float32Array) {
  const size = SAMPLE_RATE / 20;
  let loudest = 0;
  for (let start = 0; start < samples.length; start += size / 5) {
    let energy = 0;
    for (const s of samples.subarray(start, start + size)) {
      energy += s * s;
    }
    loudest = Math.max(loudest, Math.sqrt(energy / size));
  }
  return loudest;
}

const slowest = (id: EffectId) => Math.min(...VARIANTS.map((v) => playbackRate(id, v, 0)));

test.each([...EFFECT_IDS, ...BAKERY, ...MINIMARKET, "drawer" as const])(
  "%s is clean, in the family and repeatable",
  (id) => {
    const samples = renderEffect(id);
    const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
    expect(samples.every(Number.isFinite)).toBe(true);
    expect(peak).toBeLessThanOrEqual(1);
    expect(Math.abs(samples[0]!)).toBeLessThan(0.005);
    expect(Math.abs(samples.at(-1)!)).toBeLessThan(0.005);
    const family = ["tap", "key", "price", "right", "again", "money"] as const;
    const loudest = Math.max(...family.map((other) => loudness(renderEffect(other))));
    expect(loudness(samples)).toBeGreaterThan(0.08);
    // The results are the moment of the shift, so they may stand a little above the rest.
    expect(loudness(samples)).toBeLessThanOrEqual(loudest * (RESULTS.has(id) ? 1.2 : 1));
    if (!RESULTS.has(id)) {
      expect(samples.length / SAMPLE_RATE / slowest(id)).toBeLessThan(0.5);
    }
    expect(renderEffect(id)).toEqual(samples);
  },
);

test("the badge tune is about 2 seconds", () => {
  expect(renderEffect("badge").length / SAMPLE_RATE).toBeCloseTo(2, 0);
});

test("only the sounds marked in the table vary", () => {
  const varies = [...EFFECT_IDS, ...BAKERY, ...MINIMARKET].filter(
    (id) => playbackRate(id, undefined, 0) !== 1,
  );
  expect(varies.join()).toBe("tap,key,price,nenek,bag,coin,hello,bye,meow,tray,slide");
});

test("each customer has a voice, each star and tier is higher and go is higher", () => {
  for (const id of ["hello", "bye"] as const) {
    const ranges = SPEAKERS.map((who) => [playbackRate(id, who, 0), playbackRate(id, who, 1)]);
    const edges = ranges.flat();
    expect(edges).toEqual(edges.toSorted((a, b) => a - b));
    expect(new Set(edges).size).toBe(edges.length);
    expect((["ibu", "kid", "bapak"] as const).map((who) => playbackRate(id, who, 0.5))).toEqual([
      1.08, 1.4, 0.76,
    ]);
  }
  expect([0, 1, 2].map((tier) => playbackRate("tier", tier, 0))).toEqual([1, 1.26, 1.5]);
  expect([0, 1, 2].map((star) => playbackRate("star", star))).toEqual([1, 1.26, 1.5]);
  expect([0, 1, 2, 3].map((step) => playbackRate("count", step))).toEqual([1, 1, 1, 1.5]);
});

test("every call succeeds where there is no AudioContext", () => {
  expect(typeof AudioContext !== "undefined").toBe(false);
  expect(() => {
    for (const id of [...EFFECT_IDS, ...BAKERY, ...MINIMARKET]) {
      play(id);
    }
    setEffects(false);
    setMusic(false);
    setEffects(true);
  }).not.toThrow();
});

test("a coin is lower for a larger value, also with the variation", () => {
  const rates = [20, 10, 5, 2, 1].flatMap((value) => [
    playbackRate("coin", value, 0),
    playbackRate("coin", value, 1),
  ]);
  expect(rates).toEqual(rates.toSorted((a, b) => a - b));
  expect(new Set(rates).size).toBe(rates.length);
  expect(playbackRate("coin", undefined, 0.5)).toBe(1);
});

test("the eight voices of the market queue stay apart, and leave is the same for all", () => {
  const queue = ["kakek", "bapak", "ojek", "koki", "ibu", "tante", "kid", "adik"] as const;
  for (const id of ["hello", "bye"] as const) {
    const rates = queue.flatMap((who) => [playbackRate(id, who, 0), playbackRate(id, who, 1)]);
    expect(rates).toEqual(rates.toSorted((a, b) => a - b));
    expect(new Set(rates).size).toBe(rates.length);
  }
  expect(new Set(queue.map((who) => playbackRate("leave", who))).size).toBe(1);
});

test("each new voice of the minimarket stays apart from everyone in World 4", () => {
  const fresh = ["satpam", "koper", "pantai", "lari", "dino"] as const;
  // oxfmt-ignore
  const others = ["ojek", "pos", "ibu", "koki", "guru", "kid", "tante", "kribo", "bapak", "kakek", "adik"] as const;
  for (const id of ["hello", "bye"] as const) {
    for (const who of fresh) {
      for (const other of [...others, ...fresh].filter((name) => name !== who)) {
        const apart =
          playbackRate(id, who, 1) < playbackRate(id, other, 0) ||
          playbackRate(id, who, 0) > playbackRate(id, other, 1);
        expect(`${who} ${other} ${apart}`).toBe(`${who} ${other} true`);
      }
      // Effects stay shorter than half a second at the lowest voice.
      const seconds = renderEffect(id).length / SAMPLE_RATE / playbackRate(id, who, 0);
      expect(seconds).toBeLessThan(0.5);
    }
  }
});
