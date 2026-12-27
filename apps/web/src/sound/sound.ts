import { EFFECT_IDS, playbackRate, renderEffect, twinRate } from "./effects";
import type { EffectId, Variant } from "./effects";
import type * as Sequencer from "./music";
import type { TrackName } from "./tracks";
import { SAMPLE_RATE } from "./zzfx";

export { EFFECT_IDS, type EffectId, type TrackName, type Variant };

type Audio = { context: AudioContext; effects: GainNode; music: GainNode };

const FIRST_BATCH: ReadonlyArray<EffectId> = ["tap", "key"];
const FADE_SECONDS = 0.01;

// undefined: not opened yet. null: no audio on this device, for good.
let audio: Audio | null | undefined;
const enabled = { effects: true, music: true };
const buffers = new Map<EffectId, AudioBuffer>();
// The last sound asked for while the context was not running.
let waiting: AudioBufferSourceNode | undefined;

// The music asked for. The sequencer may load later, or never.
let track: TrackName | null = null;
let tempo: number | undefined;
let ducked = false;
let music: ReturnType<typeof Sequencer.createMusic> | undefined;
let loading: Promise<void> | undefined;

/** Call it from a tap: the first call opens the audio. Never throws. */
export function play(id: EffectId, variant?: Variant): void {
  if (!enabled.effects) {
    return;
  }
  try {
    const open = openAudio();
    if (!open) {
      return;
    }
    const start = (rate: number, delay = 0) => {
      const source = open.context.createBufferSource();
      source.buffer = bufferFor(open.context, id);
      source.playbackRate.value = rate;
      source.connect(open.effects);
      source.start(open.context.currentTime + delay);
      return source;
    };
    const source = start(playbackRate(id, variant));
    const twin = twinRate(id, variant);
    // Not on a stopped clock: only one sound waits for it.
    if (twin && open.context.state === "running") {
      start(twin, 0.1);
    }
    if (open.context.state !== "running") {
      // A stopped clock holds every start, and on resume they would all sound at once and add up.
      waiting?.stop();
      waiting = source;
    }
  } catch {
    // A missing sound must never break the game.
  }
}

/** The track of this screen, or null for none. It starts at the first tap. Never throws. */
export function playMusic(next: TrackName | null): void {
  // A new track starts at its own tempo.
  if (next !== track) {
    tempo = undefined;
  }
  track = next;
  // Each tap tries again: the first one opens the audio, a later one wakes it after a call.
  addEventListener("pointerup", syncMusic, true);
  addEventListener("keydown", syncMusic, true);
  syncMusic();
}

export function setTempo(beatsPerMinute: number): void {
  tempo = beatsPerMinute;
  syncMusic();
}

/** Quieter while Nenek helps. */
export function duckMusic(on: boolean): void {
  ducked = on;
  syncMusic();
}

export const setEffects = (on: boolean) => setSwitch("effects", on);
export function setMusic(on: boolean) {
  setSwitch("music", on);
  syncMusic();
}

function syncMusic(tap?: Event) {
  try {
    const wanted = enabled.music ? track : null;
    // No context before a tap: the browser warns about it.
    if (wanted && (audio || (navigator.userActivation?.hasBeenActive ?? tap))) {
      const open = openAudio();
      if (open) {
        loading ??= import("./music")
          .then(({ createMusic }) => {
            music = createMusic(open.context, open.music);
            syncMusic();
          })
          // No music this time. The next call tries again.
          .catch(() => void (loading = undefined));
      }
    }
    music?.set(wanted, tempo, ducked);
  } catch {
    // A missing sound must never break the game.
  }
}

function setSwitch(side: "effects" | "music", on: boolean) {
  enabled[side] = on;
  if (!audio) {
    return;
  }
  const { gain } = audio[side];
  const now = audio.context.currentTime;
  gain.cancelScheduledValues(now);
  // A short ramp, because a jump in gain clicks.
  gain.setTargetAtTime(on ? 1 : 0, now, FADE_SECONDS);
}

function openAudio(): Audio | null {
  if (audio === undefined) {
    try {
      const context = new AudioContext();
      const gainFor = (on: boolean) => {
        const node = context.createGain();
        node.gain.value = on ? 1 : 0;
        node.connect(context.destination);
        return node;
      };
      audio = { context, effects: gainFor(enabled.effects), music: gainFor(enabled.music) };
      for (const id of FIRST_BATCH) {
        bufferFor(context, id);
      }
      buildLater(
        context,
        EFFECT_IDS.filter((id) => !FIRST_BATCH.includes(id)),
      );
    } catch {
      audio = null;
    }
  }
  if (audio && audio.context.state !== "running") {
    resume();
    // A touch pointerdown may not unlock audio, but the pointerup of the same tap does.
    addEventListener("pointerup", resume, { once: true, capture: true });
  }
  return audio;
}

function resume() {
  audio?.context.resume().catch(() => {});
}

function bufferFor(context: AudioContext, id: EffectId) {
  let buffer = buffers.get(id);
  if (!buffer) {
    const samples = renderEffect(id);
    buffer = context.createBuffer(1, samples.length, SAMPLE_RATE);
    buffer.getChannelData(0).set(samples);
    buffers.set(id, buffer);
  }
  return buffer;
}

function buildLater(context: AudioContext, [id, ...rest]: Array<EffectId>) {
  if (!id) {
    return;
  }
  const build = () => {
    bufferFor(context, id);
    buildLater(context, rest);
  };
  // Many Safari versions have no requestIdleCallback.
  if (typeof requestIdleCallback !== "undefined") {
    requestIdleCallback(build);
  } else {
    setTimeout(build, 50);
  }
}
