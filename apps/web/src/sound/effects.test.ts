import "@laris/game/branch";
import { customerAt } from "@laris/game/customer";
import { expect, test } from "bun:test";
import { EFFECT_IDS, playbackRate, renderEffect, twinRate } from "./effects";
import type { EffectId } from "./effects";
import "./bakery";
import "./branch";
import "./chicken";
import "./hypermarket";
import "./market";
import "./minimarket";
import { play, setEffects, setMusic } from "./sound";
import { SAMPLE_RATE } from "./zzfx";

const BAKERY = ["tray", "slide", "box", "tier"] as const;
const MINIMARKET = ["scan", "nofind", "belt", "shelf"] as const;
const HYPERMARKET = ["free", "speaker", "rush", "heavy"] as const;
const MAP = ["cluck", "cheep"] as const;
const BRANCH = ["cloth", "ticket", "bus"] as const;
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

const LATER = [...BAKERY, ...MINIMARKET, ...HYPERMARKET, ...MAP, ...BRANCH] as const;

test.each([...EFFECT_IDS, ...LATER, "drawer" as const])(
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
    if (!RESULTS.has(id) && id !== "bus") {
      expect(samples.length / SAMPLE_RATE / slowest(id)).toBeLessThan(0.5);
    }
    expect(renderEffect(id)).toEqual(samples);
  },
);

test("the badge tune is about 2 seconds", () => {
  expect(renderEffect("badge").length / SAMPLE_RATE).toBeCloseTo(2, 0);
});

test("only the sounds marked in the table vary", () => {
  const varies = [...EFFECT_IDS, ...LATER].filter((id) => playbackRate(id, undefined, 0) !== 1);
  expect(varies.join()).toBe(
    "tap,key,price,nenek,bag,coin,hello,bye,meow,tray,slide,cluck,cheep,cloth",
  );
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
    for (const id of [...EFFECT_IDS, ...LATER]) {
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

// No gap is left between the older voices, so each new one is apart from the other new ones and
// from those who can queue with them (PEOPLE and `first` in the game's rules).
test("each new voice of the hypermarket stays apart from its neighbours in the queue", () => {
  const fresh = ["kupon", "kembar", "gamer", "kuat", "piyama"] as const;
  const neighbours = {
    kupon: ["satpam", "koki", "tante", "bapak", "dino", "kakek", "adik"],
    kembar: ["satpam", "koki", "tante", "kakek", "adik", "guru", "ibu", "lari"],
    gamer: ["satpam", "koki", "tante", "bapak", "guru", "ibu", "lari", "ojek", "kid", "koper"],
    kuat: ["satpam", "koki", "tante"],
    piyama: ["satpam", "koki", "tante", "bapak"],
  } as const;
  for (const id of ["hello", "bye"] as const) {
    for (const who of fresh) {
      for (const other of [...neighbours[who], ...fresh].filter((name) => name !== who)) {
        const apart =
          playbackRate(id, who, 1) < playbackRate(id, other, 0) ||
          playbackRate(id, who, 0) > playbackRate(id, other, 1);
        expect(`${who} ${other} ${apart}`).toBe(`${who} ${other} true`);
      }
      const seconds = renderEffect(id).length / SAMPLE_RATE / playbackRate(id, who, 0);
      expect(seconds).toBeLessThan(0.5);
    }
    // The twins: two high voices, the second a little later.
    const second = twinRate(id, "kembar", 0.5)!;
    expect(Math.min(second, playbackRate(id, "kembar", 0.5))).toBeGreaterThan(1.3);
    expect(second).not.toBe(playbackRate(id, "kembar", 0.5));
    const twinSeconds = renderEffect(id).length / SAMPLE_RATE / twinRate(id, "kembar", 0)!;
    expect(0.1 + twinSeconds).toBeLessThan(0.5);
  }
  expect([twinRate("hello", "ibu"), twinRate("leave", "kembar")]).toEqual([undefined, undefined]);
});

const peak = (samples: Float32Array) => samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);

test("rush starts softly and never stands above a star", () => {
  const rush = renderEffect("rush");
  expect(peak(rush)).toBeLessThanOrEqual(peak(renderEffect("star")));
  expect(loudness(rush)).toBeLessThanOrEqual(loudness(renderEffect("star")));
  expect(peak(rush.subarray(0, SAMPLE_RATE * 0.05))).toBeLessThan(peak(rush) / 2);
});

test("most of heavy is where a phone speaker can play", () => {
  // A high-pass of the first order at 200 Hz.
  const samples = renderEffect("heavy");
  const keep = 1 / (1 + (2 * Math.PI * 200) / SAMPLE_RATE);
  let out = 0;
  const high = samples.map((s, i) => (out = keep * (out + s - (samples[i - 1] ?? 0))));
  const energy = (a: Float32Array) => a.reduce((sum, s) => sum + s * s, 0);
  expect(energy(high) / energy(samples)).toBeGreaterThan(0.5);
});

test("bus is at most 1 second, and no sound of World 6 starts with a bang", () => {
  expect(renderEffect("bus").length / SAMPLE_RATE).toBeLessThanOrEqual(1);
  for (const id of BRANCH) {
    const samples = renderEffect(id);
    expect(peak(samples.subarray(0, SAMPLE_RATE * 0.01))).toBeLessThan(peak(samples) / 2);
  }
});

test("each new voice of the branches stays apart from those who queue beside it", () => {
  const fresh = ["syal", "dalang", "selancar", "konten", "cilik"] as const;
  const isFresh = new Set<string>(fresh);
  // One at the station, two behind, and the one who leaves.
  const pairs = new Set<string>();
  for (const stage of ["6-1", "6-2", "6-3", "6-4"] as const) {
    const queue = Array.from({ length: 30 }, (_, i) => customerAt(stage, 1, i).regular);
    for (const [i, who] of queue.entries()) {
      for (const other of queue.slice(Math.max(0, i - 3), i + 4)) {
        if (isFresh.has(who) && other !== who) {
          pairs.add(`${who} ${other}`);
        }
      }
    }
  }
  for (const who of fresh) {
    for (const other of fresh) {
      if (other !== who) {
        pairs.add(`${who} ${other}`);
      }
    }
  }
  for (const pair of pairs) {
    const [who, other] = pair.split(" ") as [(typeof fresh)[number], (typeof fresh)[number]];
    for (const id of ["hello", "bye"] as const) {
      const apart =
        playbackRate(id, who, 1) < playbackRate(id, other, 0) ||
        playbackRate(id, who, 0) > playbackRate(id, other, 1);
      expect(`${pair} ${apart}`).toBe(`${pair} true`);
      expect(renderEffect(id).length / SAMPLE_RATE / playbackRate(id, who, 0)).toBeLessThan(0.5);
    }
  }
  // Bos Cilik is the smallest.
  for (const other of [...pairs].map((pair) => pair.split(" ")[1])) {
    if (other !== "cilik") {
      expect(playbackRate("hello", "cilik", 0.5)).toBeGreaterThan(
        playbackRate("hello", other as (typeof fresh)[number], 0.5),
      );
    }
  }
});
