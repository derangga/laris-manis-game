import { expect, test } from "bun:test";
import { EFFECT_IDS, playbackRate, renderEffect, SLOWEST_RATE } from "./effects";
import { play, setEffects, setMusic } from "./sound";
import { SAMPLE_RATE } from "./zzfx";

test.each(EFFECT_IDS)("%s is short, clean and repeatable", (id) => {
  const samples = renderEffect(id);
  const peak = samples.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  expect(samples.every(Number.isFinite)).toBe(true);
  expect(peak).toBeGreaterThan(0);
  expect(peak).toBeLessThanOrEqual(1);
  expect(samples.length / SAMPLE_RATE / SLOWEST_RATE).toBeLessThan(0.5);
  expect(renderEffect(id)).toEqual(samples);
});

test("only tap, key and price vary in pitch, down to the slowest rate", () => {
  const slowest = EFFECT_IDS.map((id) => playbackRate(id, 0));
  expect(slowest).toEqual([SLOWEST_RATE, SLOWEST_RATE, SLOWEST_RATE, 1, 1, 1]);
});

test("every call succeeds where there is no AudioContext", () => {
  expect(typeof AudioContext).toBe("undefined");
  expect(() => {
    for (const id of EFFECT_IDS) play(id);
    setEffects(false);
    setMusic(false);
    setEffects(true);
  }).not.toThrow();
});
