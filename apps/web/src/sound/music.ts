// Our own sequencer. Its own chunk: sound.ts loads it once the audio is open.
import { TRACKS } from "./tracks";
import type { Instrument, Note, Track, TrackName } from "./tracks";
import { SAMPLE_RATE } from "./zzfx";

// Notes are placed this far ahead on the audio clock, so a busy page leaves no gap.
const AHEAD_SECONDS = 0.4;
const TICK_MS = 100;
const CROSSFADE_SECONDS = 1.2;
// With no next track the music goes quickly, as in a pause.
const STOP_SECONDS = 0.3;
const DUCK_SECONDS = 0.4;
const DUCKED = 0.4;

// The position is in beats, so a new tempo only changes how fast beats pass.
type Player = {
  name: TrackName;
  bpm: number;
  gain: GainNode;
  // The next beat to place, and its time on the audio clock.
  beat: number;
  time: number;
  // Set while it fades out under the next track.
  until?: number;
};

/** The notes in [from, to), in beats that count on through every repeat of the loop. */
export function notesBetween({ notes, beats }: Track, from: number, to: number): Array<Note> {
  const found: Array<Note> = [];
  for (let loop = Math.floor(from / beats); loop * beats < to; loop++) {
    for (const note of notes) {
      const beat = loop * beats + note.beat;
      if (beat >= from && beat < to) {
        found.push({ ...note, beat });
      }
    }
  }
  return found;
}

const isHidden = () => typeof document !== "undefined" && document.hidden;

export function createMusic(context: BaseAudioContext, output: AudioNode) {
  const duck = context.createGain();
  duck.connect(output);
  const instruments = renderInstruments(context);
  let players: Array<Player> = [];
  let ducked = false;
  let timer: ReturnType<typeof setInterval> | undefined;

  function ramp({ gain }: GainNode, to: number, seconds: number) {
    const now = context.currentTime;
    const from = gain.value;
    gain.cancelScheduledValues(now);
    gain.setValueAtTime(from, now);
    gain.linearRampToValueAtTime(to, now + seconds);
  }

  function fadeIn() {
    const node = context.createGain();
    node.connect(duck);
    node.gain.value = 0;
    ramp(node, 1, CROSSFADE_SECONDS);
    return node;
  }

  function tick() {
    const now = context.currentTime;
    players = players.filter(({ until }) => until === undefined || until > now);
    for (const player of players) {
      // Fallen behind (a stalled timer, a hidden page): go on from here, never a burst of late notes.
      if (player.time < now) {
        player.time = now + 0.05;
      }
      const end = Math.min(now + AHEAD_SECONDS, player.until ?? Infinity);
      if (end <= player.time) {
        continue;
      }
      const beatSeconds = 60 / player.bpm;
      const to = player.beat + (end - player.time) / beatSeconds;
      for (const note of notesBetween(TRACKS[player.name], player.beat, to)) {
        const { buffer, midi } = instruments[note.instrument];
        const source = context.createBufferSource();
        source.buffer = buffer;
        source.playbackRate.value = 2 ** ((note.midi - midi) / 12);
        source.connect(player.gain);
        source.start(player.time + (note.beat - player.beat) * beatSeconds);
      }
      player.beat = to;
      player.time = end;
    }
    if (!players.length) {
      stopTimer();
    }
  }

  function startTimer() {
    if (timer !== undefined || isHidden() || !players.length) {
      return;
    }
    timer = setInterval(tick, TICK_MS);
    tick();
  }

  function stopTimer() {
    clearInterval(timer);
    timer = undefined;
  }

  function onVisibility() {
    if (isHidden()) {
      stopTimer();
      for (const player of players) {
        // Notes already placed stay silent in the old gain, and are placed again on return.
        ramp(player.gain, 0, 0.02);
        const unheard = Math.max(0, player.time - context.currentTime);
        // The small step back keeps a note that rounding would leave just behind.
        player.beat = Math.max(0, player.beat - (unheard * player.bpm) / 60 - 1e-6);
        player.time = 0;
      }
      players = players.filter(({ until }) => until === undefined);
    } else {
      // One stopped meanwhile is over, also when a frozen clock never reached its end.
      players = players.filter(({ until }) => until === undefined);
      for (const player of players) {
        player.gain = fadeIn();
      }
      startTimer();
    }
  }
  if (typeof document !== "undefined") {
    document.addEventListener("visibilitychange", onVisibility);
  }

  /** The state wanted now. The same state again changes nothing. */
  function set(name: TrackName | null, tempo?: number, duckOn = false) {
    let current = players.find(({ until }) => until === undefined);
    if (name !== (current?.name ?? null)) {
      const seconds = name ? CROSSFADE_SECONDS : STOP_SECONDS;
      const end = context.currentTime + seconds;
      // To silence also a track that was still fading under this one.
      const replaced = current ? [current] : [];
      for (const player of name ? replaced : players) {
        player.until = Math.min(player.until ?? end, end);
        ramp(player.gain, 0, seconds);
      }
      current = undefined;
      if (name) {
        current = { name, bpm: 0, gain: fadeIn(), beat: 0, time: 0 };
        players.push(current);
      }
    }
    if (current) {
      current.bpm = tempo ?? TRACKS[current.name].bpm;
    }
    if (duckOn !== ducked) {
      ducked = duckOn;
      ramp(duck, ducked ? DUCKED : 1, DUCK_SECONDS);
    }
    startTimer();
  }

  return { set, tick };
}

// A metallophone. Two partials that almost meet make a slow wave, as a pair of bars does.
const BARS: Array<[number, number, number]> = [
  [1, 0.7, 0.45],
  [1.006, 0.45, 0.45],
  [2.76, 0.2, 0.18],
  [5.4, 0.06, 0.05],
];

// One buffer for each instrument, at the pitch `midi`. Its loudness sets the mix.
function renderInstruments(context: BaseAudioContext) {
  const buffer = (seconds: number, wave: (t: number) => number, attack = 0.006, release = 0.05) => {
    const audio = context.createBuffer(1, Math.round(seconds * SAMPLE_RATE), SAMPLE_RATE);
    const samples = audio.getChannelData(0);
    for (let i = 0; i < samples.length; i++) {
      const t = i / SAMPLE_RATE;
      // In and out from zero, so no note clicks.
      samples[i] = wave(t) * Math.min(1, t / attack, (seconds - t) / release);
    }
    return audio;
  };
  // Sine partials, each one with its own decay: [times the frequency, volume, seconds].
  // A blown one comes in and goes out slower than a struck one.
  const struck = (
    midi: number,
    seconds: number,
    volume: number,
    partials: Array<[number, number, number]>,
    attack?: number,
    release?: number,
  ) => {
    const radians = 2 * Math.PI * 440 * 2 ** ((midi - 69) / 12);
    const wave = (t: number) =>
      partials.reduce(
        (sum, [ratio, level, decay]) =>
          sum + level * Math.sin(radians * ratio * t) * Math.exp(-t / decay),
        0,
      ) * volume;
    return { midi, buffer: buffer(seconds, wave, attack, release) };
  };
  let last = 0;
  return {
    marimba: struck(72, 0.9, 0.085, [
      [1, 1, 0.3],
      [3.93, 0.2, 0.05],
      [9.2, 0.05, 0.02],
    ]),
    pluck: struck(48, 2, 0.043, [
      [1, 1, 0.7],
      [2, 0.5, 0.4],
      [3, 0.25, 0.25],
      [4, 0.12, 0.15],
    ]),
    // Partials that are not whole multiples are what rings like a small bell.
    bell: struck(84, 1.2, 0.05, [
      [1, 1, 0.45],
      [2.76, 0.25, 0.12],
      [5.4, 0.08, 0.04],
    ]),
    flute: struck(
      72,
      0.9,
      0.056,
      [
        [1, 1, 0.9],
        [2, 0.12, 0.6],
        [3, 0.04, 0.4],
      ],
      0.06,
      0.3,
    ),
    metal: struck(72, 1.5, 0.06, BARS),
    // The smaller one of a pair, for the higher bars.
    smallMetal: struck(84, 1.2, 0.092, BARS),
    horn: struck(
      60,
      0.9,
      0.042,
      [
        [1, 1, 0.9],
        [2, 0.55, 0.6],
        [3, 0.3, 0.45],
        [4, 0.15, 0.3],
        [5, 0.07, 0.2],
      ],
      0.05,
      0.25,
    ),
    shaker: {
      midi: 60,
      // The difference of two noise samples keeps only the high hiss.
      buffer: buffer(0.12, (t) => {
        const next = Math.random() * 2 - 1;
        const hiss = next - last;
        last = next;
        return hiss * 0.01 * Math.min(1, t / 0.015) * Math.exp(-t / 0.03);
      }),
    },
  } satisfies Record<Instrument, { midi: number; buffer: AudioBuffer }>;
}
