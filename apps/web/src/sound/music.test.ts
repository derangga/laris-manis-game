import { expect, test } from "bun:test";
import { createMusic, notesBetween } from "./music";
import { duckMusic, playMusic, setMusic, setTempo } from "./sound";
import { TRACKS, track } from "./tracks";
import type { TrackName } from "./tracks";
import { SAMPLE_RATE } from "./zzfx";

const NAMES = Object.keys(TRACKS) as Array<TrackName>;

// Only what the sequencer calls, with a clock the test moves.
function fakeContext() {
  const starts: Array<{ time: number; rate: number }> = [];
  const context = {
    currentTime: 0,
    createGain: () => ({
      connect() {},
      gain: {
        value: 1,
        cancelScheduledValues() {},
        setValueAtTime() {},
        linearRampToValueAtTime() {},
      },
    }),
    createBuffer: (_: number, length: number) => ({
      getChannelData: () => new Float32Array(length),
    }),
    createBufferSource: () => {
      const source = {
        playbackRate: { value: 1 },
        connect() {},
        start: (time: number) => void starts.push({ time, rate: source.playbackRate.value }),
      };
      return source;
    },
  };
  return { context, starts };
}

function run(name: TrackName, seconds: number, tempo?: number) {
  const { context, starts } = fakeContext();
  const music = createMusic(context as unknown as AudioContext, {} as AudioNode);
  music.set(name, tempo);
  // Uneven steps, like a real timer.
  for (let i = 0; context.currentTime < seconds; i++) {
    context.currentTime += 0.09 + (i % 7) * 0.02;
    music.tick();
  }
  const end = context.currentTime;
  music.set(null);
  context.currentTime += 5;
  music.tick();
  return { starts, end };
}

test.each(NAMES)("%s loops for at least 45 seconds", (name) => {
  const { beats, bpm, notes } = TRACKS[name];
  expect((beats * 60) / bpm).toBeGreaterThanOrEqual(45);
  expect(notes.every((n) => Number.isFinite(n.midi) && n.beat >= 0 && n.beat < beats)).toBe(true);
});

test("bakery is in three beats and still loops for 45 seconds at its faster tempo", () => {
  const { beats, notes } = TRACKS.bakery;
  expect(beats).toBe(32 * 3);
  expect((beats * 60) / 108).toBeGreaterThanOrEqual(45);
  const bass = notes.filter((n) => n.instrument === "pluck" && n.midi < 52);
  expect(bass.map((n) => n.beat)).toEqual(Array.from({ length: 32 }, (_, bar) => bar * 3));
});

test("market still loops for 45 seconds at its faster tempo", () => {
  expect(TRACKS.market.bpm).toBe(104);
  expect((TRACKS.market.beats * 60) / 116).toBeGreaterThanOrEqual(45);
});

test("minimarket is a bell over plucked strings and loops for 45 seconds at 116", () => {
  const { bpm, beats, notes } = TRACKS.minimarket;
  expect(bpm).toBe(104);
  expect((beats * 60) / 116).toBeGreaterThanOrEqual(45);
  expect(new Set(notes.map((n) => n.instrument))).toEqual(new Set(["bell", "pluck"]));
});

test("hypermarket is marimba with strings and loops for 45 seconds at 120", () => {
  const { bpm, beats, notes } = TRACKS.hypermarket;
  expect(bpm).toBe(108);
  expect((beats * 60) / 120).toBeGreaterThanOrEqual(45);
  expect(new Set(notes.map((n) => n.instrument))).toEqual(new Set(["marimba", "pluck", "shaker"]));
});

test("the rush tempo comes and goes without a gap or a restart", () => {
  const { context, starts } = fakeContext();
  const music = createMusic(context as unknown as AudioContext, {} as AudioNode);
  music.set("hypermarket", 108);
  for (const bpm of [120, 108]) {
    for (const until = context.currentTime + 20; context.currentTime < until;) {
      context.currentTime += 0.1;
      music.tick();
    }
    music.set("hypermarket", bpm);
  }
  for (const until = context.currentTime + 20; context.currentTime < until;) {
    context.currentTime += 0.1;
    music.tick();
  }
  const times = starts.map((s) => s.time).sort((a, b) => a - b);
  // Something sounds on every eighth, so the longest wait is one eighth at the slower tempo.
  const waits = times.slice(1).map((time, i) => time - times[i]!);
  expect(Math.max(...waits)).toBeLessThanOrEqual(30 / 108 + 1e-6);
  // Every note once and in order: each pitch of the loop as often as it is written.
  const bases = {
    marimba: 72,
    pluck: 48,
    shaker: 60,
    bell: 84,
    flute: 72,
    metal: 72,
    smallMetal: 84,
    horn: 60,
  };
  const expected = notesBetween(TRACKS.hypermarket, 0, 200)
    .sort((a, b) => a.beat - b.beat)
    .slice(0, starts.length)
    .map((n) => 2 ** ((n.midi - bases[n.instrument]) / 12));
  const played = starts.toSorted((a, b) => a.time - b.time).map((s) => s.rate);
  const byBar = (rates: Array<number>) =>
    Array.from({ length: Math.floor(rates.length / 16) - 1 }, (_, i) =>
      rates.slice(i * 16, i * 16 + 16).toSorted((a, b) => a - b),
    );
  expect(byBar(played)).toEqual(byBar(expected));
  music.set(null);
  context.currentTime += 5;
  music.tick();
});

// One loop of a track, mixed as the sound card would.
function mixdown(name: TrackName) {
  const { beats, bpm } = TRACKS[name];
  const { context, starts } = fakeContext();
  const sounds: Array<{ time: number; rate: number; data: Float32Array }> = [];
  const real = {
    ...context,
    createBuffer: (_: number, length: number) => {
      const data = new Float32Array(length);
      return { getChannelData: () => data };
    },
    createBufferSource: () => {
      const source = context.createBufferSource() as ReturnType<
        typeof context.createBufferSource
      > & { buffer: { getChannelData: () => Float32Array } };
      const start = source.start;
      source.start = (time: number) => {
        start(time);
        sounds.push({
          time,
          rate: source.playbackRate.value,
          data: source.buffer.getChannelData(),
        });
      };
      return source;
    },
  };
  const music = createMusic(real as unknown as AudioContext, {} as AudioNode);
  music.set(name);
  const seconds = (beats * 60) / bpm;
  while (real.currentTime < seconds) {
    real.currentTime += 0.1;
    music.tick();
  }
  music.set(null);
  real.currentTime += 5;
  music.tick();
  const out = new Float32Array(Math.ceil((seconds + 4) * SAMPLE_RATE));
  for (const { time, rate, data } of sounds.slice(0, starts.length)) {
    if (time < seconds) {
      const from = Math.round(time * SAMPLE_RATE);
      for (let i = 0; i * rate < data.length && from + i < out.length; i++) {
        out[from + i]! += data[Math.floor(i * rate)]!;
      }
    }
  }
  const peak = out.reduce((max, s) => Math.max(max, Math.abs(s)), 0);
  const rms = Math.sqrt(out.reduce((sum, s) => sum + s * s, 0) / (seconds * SAMPLE_RATE));
  return { peak, rms };
}

test("hypermarket is as loud as the other tracks", () => {
  const others = (["warung", "market", "bakery", "minimarket"] as const).map(mixdown);
  const { peak, rms } = mixdown("hypermarket");
  expect(peak).toBeLessThanOrEqual(Math.max(...others.map((o) => o.peak)) * 1.1);
  expect(rms).toBeLessThanOrEqual(Math.max(...others.map((o) => o.rms)) * 1.15);
  expect(rms).toBeGreaterThanOrEqual(Math.min(...others.map((o) => o.rms)));
});

test("a bar with a melody or a shaker of the wrong length throws", () => {
  const score = { bpm: 96, strings: "0.c.c.", lead: "marimba" } as const;
  expect(() => track({ ...score, bars: ["C 3...5."] })).not.toThrow();
  expect(() => track({ ...score, bars: ["C 3...5..."] })).toThrow("length");
  expect(() => track({ ...score, bars: ["C 3..."] })).toThrow("length");
  expect(() => track({ ...score, shaker: "..x.", bars: ["C 3...5."] })).toThrow("length");
});

test("night has only the strings", () => {
  expect(new Set(TRACKS.night.notes.map((n) => n.instrument))).toEqual(new Set(["pluck"]));
});

test("notesBetween wraps around the loop, with each note once", () => {
  const { beats, notes } = TRACKS.warung;
  const inPieces = [];
  for (let from = 0; from < beats * 3; from += 0.7) {
    inPieces.push(...notesBetween(TRACKS.warung, from, Math.min(from + 0.7, beats * 3)));
  }
  expect(inPieces.length).toBe(notes.length * 3);
});

test.each(NAMES)("ten minutes of %s have no hole and no double note", (name) => {
  const track = TRACKS[name];
  const { starts, end } = run(name, 600);
  const times = starts.map((s) => s.time).sort((a, b) => a - b);
  const loopSeconds = (track.beats * 60) / track.bpm;
  const first = times[0]!;
  // Every note of every loop, at its exact time.
  const expected = [];
  for (let loop = 0; loop * loopSeconds < end; loop++) {
    for (const note of track.notes) {
      const time = first + loop * loopSeconds + (note.beat * 60) / track.bpm;
      if (time < end) {
        expected.push(time);
      }
    }
  }
  expected.sort((a, b) => a - b);
  expect(times.length).toBeGreaterThanOrEqual(expected.length);
  expect(Math.max(...expected.map((time, i) => Math.abs(time - times[i]!)))).toBeLessThan(1e-6);
  // Past `end` there is only the look-ahead.
  expect(times.length === expected.length || times[expected.length]! >= end).toBe(true);
});

test("a stalled timer goes on without a burst of late notes", () => {
  const { context, starts } = fakeContext();
  const music = createMusic(context as unknown as AudioContext, {} as AudioNode);
  music.set("warung");
  starts.length = 0;
  context.currentTime = 100;
  music.tick();
  expect(starts.length).toBeLessThan(12);
  expect(starts.every((s) => s.time >= 100)).toBe(true);
  music.set(null);
  context.currentTime = 200;
  music.tick();
});

test("no track: nothing is placed past the short fade", () => {
  const { context, starts } = fakeContext();
  const music = createMusic(context as unknown as AudioContext, {} as AudioNode);
  music.set("map");
  context.currentTime = 0.1;
  music.tick();
  music.set("warung");
  music.set(null);
  starts.length = 0;
  for (context.currentTime = 0.2; context.currentTime < 3; context.currentTime += 0.1) {
    music.tick();
  }
  expect(starts.every((s) => s.time < 0.4)).toBe(true);
});

test("a hidden page places no notes, and goes on from the unheard ones", () => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  Object.assign(globalThis, { document: page });
  try {
    const { context, starts } = fakeContext();
    const music = createMusic(context as unknown as AudioContext, {} as AudioNode);
    music.set("warung");
    const placed = starts.length;
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    context.currentTime = 30;
    music.set("warung");
    expect(starts.length).toBe(placed);
    page.hidden = false;
    page.dispatchEvent(new Event("visibilitychange"));
    // The same notes as at the start: none of them was heard.
    expect(starts.slice(placed).map((s) => s.rate)).toEqual(
      starts.slice(0, placed).map((s) => s.rate),
    );
    music.set(null);
    context.currentTime = 40;
    music.tick();
  } finally {
    delete (globalThis as { document?: unknown }).document;
  }
});

test("music stopped while the page is hidden and the sound clock is frozen stays silent", () => {
  const page = Object.assign(new EventTarget(), { hidden: false });
  Object.assign(globalThis, { document: page });
  try {
    const { context, starts } = fakeContext();
    const music = createMusic(context as unknown as AudioContext, {} as AudioNode);
    music.set("warung");
    page.hidden = true;
    page.dispatchEvent(new Event("visibilitychange"));
    // The pause comes after it, and an iPhone holds the clock.
    music.set(null);
    const before = starts.length;
    page.hidden = false;
    page.dispatchEvent(new Event("visibilitychange"));
    music.tick();
    expect(starts.length).toBe(before);
  } finally {
    delete (globalThis as { document?: unknown }).document;
  }
});

test("every music call succeeds where there is no AudioContext", () => {
  expect(() => {
    playMusic("warung");
    setTempo(112);
    duckMusic(true);
    setMusic(false);
    setMusic(true);
    dispatchEvent(new Event("pointerup"));
    playMusic(null);
  }).not.toThrow();
});

const CITIES = ["bandung", "yogya", "bali", "jakarta"] as const;
// The melody of a version: what is neither the strings nor the shaker.
const leadOf = (name: TrackName) =>
  TRACKS[name].notes.filter((n) => n.instrument !== "pluck" && n.instrument !== "shaker");

test("the four cities share one melody, and each has its own lead", () => {
  const melody = (name: TrackName) => leadOf(name).map((n) => [n.beat, n.midi % 12]);
  expect(melody("bandung").length).toBeGreaterThan(80);
  for (const name of CITIES) {
    const { bpm, beats } = TRACKS[name];
    expect(bpm).toBe(100);
    expect((beats * 60) / 112).toBeGreaterThanOrEqual(45);
    expect(melody(name)).toEqual(melody("bandung"));
  }
  expect(CITIES.map((name) => [...new Set(leadOf(name).map((n) => n.instrument))])).toEqual([
    ["flute"],
    ["metal"],
    ["metal", "smallMetal"],
    ["horn"],
  ]);
  // The two metallophones of Bali take a bar each.
  expect(leadOf("bali").every((n) => (n.instrument === "metal") === n.beat % 8 < 4)).toBe(true);
});

test.each(CITIES)("%s is as loud as the other tracks", (city) => {
  const shifts = ["warung", "market", "bakery", "minimarket", "hypermarket"] as const;
  const others = shifts.map(mixdown);
  const { peak, rms } = mixdown(city);
  expect(peak).toBeLessThanOrEqual(Math.max(...others.map((o) => o.peak)));
  expect(rms).toBeLessThanOrEqual(Math.max(...others.map((o) => o.rms)));
  expect(rms).toBeGreaterThanOrEqual(Math.min(...others.map((o) => o.rms)));
});

test("home is the melody of warung on the strings at 80, and no louder than it", () => {
  const { bpm, beats, notes } = TRACKS.home;
  expect([bpm, beats]).toEqual([80, TRACKS.warung.beats]);
  expect(new Set(notes.map((n) => n.instrument))).toEqual(new Set(["pluck"]));
  const strings = new Set(notes.map((n) => `${n.beat} ${n.midi}`));
  const melody = TRACKS.warung.notes.filter((n) => n.instrument === "marimba");
  expect(melody.filter((n) => !strings.has(`${n.beat} ${n.midi - 12}`))).toEqual([]);
  const home = mixdown("home");
  const warung = mixdown("warung");
  expect(home.peak).toBeLessThanOrEqual(warung.peak);
  expect(home.rms).toBeLessThanOrEqual(warung.rms);
  expect(home.rms).toBeGreaterThanOrEqual(mixdown("night").rms);
});
