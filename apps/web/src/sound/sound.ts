import { EFFECT_IDS, playbackRate, renderEffect, type EffectId, type Variant } from "./effects";
import { SAMPLE_RATE } from "./zzfx";

export { EFFECT_IDS, type EffectId, type Variant };

type Audio = { context: AudioContext; effects: GainNode; music: GainNode };

const FIRST_BATCH: readonly EffectId[] = ["tap", "key"];
const FADE_SECONDS = 0.01;

// undefined: not opened yet. null: no audio on this device, for good.
let audio: Audio | null | undefined;
const enabled = { effects: true, music: true };
const buffers = new Map<EffectId, AudioBuffer>();
// The last sound asked for while the context was not running.
let waiting: AudioBufferSourceNode | undefined;

/** Call it from a tap: the first call opens the audio. Never throws. */
export function play(id: EffectId, variant?: Variant): void {
  if (!enabled.effects) return;
  try {
    const open = openAudio();
    if (!open) return;
    const source = open.context.createBufferSource();
    source.buffer = bufferFor(open.context, id);
    source.playbackRate.value = playbackRate(id, variant);
    source.connect(open.effects);
    source.start();
    if (open.context.state !== "running") {
      // A stopped clock holds every start, and on resume they would all sound at once and add up.
      waiting?.stop();
      waiting = source;
    }
  } catch {
    // A missing sound must never break the game.
  }
}

export const setEffects = (on: boolean) => setSwitch("effects", on);
export const setMusic = (on: boolean) => setSwitch("music", on);

function setSwitch(side: "effects" | "music", on: boolean) {
  enabled[side] = on;
  if (!audio) return;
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
      for (const id of FIRST_BATCH) bufferFor(context, id);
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

function buildLater(context: AudioContext, [id, ...rest]: EffectId[]) {
  if (!id) return;
  const build = () => {
    bufferFor(context, id);
    buildLater(context, rest);
  };
  // Many Safari versions have no requestIdleCallback.
  if (typeof requestIdleCallback === "function") requestIdleCallback(build);
  else setTimeout(build, 50);
}
