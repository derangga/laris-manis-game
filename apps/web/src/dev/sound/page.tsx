import { For } from "solid-js";
import "../../sound/bakery";
import "../../sound/branch";
import "../../sound/chicken";
import "../../sound/hypermarket";
import "../../sound/market";
import "../../sound/minimarket";
import {
  EFFECT_IDS,
  duckMusic,
  play,
  playMusic,
  setEffects,
  setMusic,
  setTempo,
} from "../../sound/sound";
import type { EffectId, TrackName, Variant } from "../../sound/sound";

const SPEAKERS = ["ibu", "kid", "bapak", "pos", "guru", "kribo", "mempelai", "pengantin"] as const;
const VARIANTS: Partial<Record<EffectId, ReadonlyArray<Variant>>> = {
  hello: SPEAKERS,
  bye: SPEAKERS,
  star: [0, 1, 2],
  count: [0, 3],
};

const TRACKS: ReadonlyArray<TrackName> = [
  "warung",
  "map",
  "night",
  "bakery",
  "market",
  "minimarket",
  "hypermarket",
  "bandung",
  "yogya",
  "bali",
  "jakarta",
  "home",
];
const TEMPOS = [66, 80, 88, 96, 100, 104, 108, 112, 116, 120];
const VALUES = [1, 2, 5, 10, 20];
const MARKET_VOICES = ["ojek", "koki", "tante", "kakek", "adik"] as const;
const MINIMARKET_VOICES = ["satpam", "dino", "lari", "koper", "pantai"] as const;

const HYPERMARKET_VOICES = ["kupon", "kembar", "gamer", "kuat", "piyama"] as const;
const BRANCH_VOICES = ["syal", "dalang", "selancar", "konten", "cilik"] as const;

const CSS = `
  main { font: 18px system-ui, sans-serif; padding: 16px; }
  .row { display: flex; flex-wrap: wrap; gap: 12px; margin-bottom: 12px; }
  button, label { min-height: 48px; min-width: 96px; font: inherit; }
  button { border: 2px solid #3b2a1a; border-radius: 12px; background: #fff; color: #3b2a1a;
    touch-action: manipulation; transition: transform 160ms cubic-bezier(0.23, 1, 0.32, 1); }
  button:active { transform: scale(0.97); }
  label { display: flex; align-items: center; gap: 8px; }
  input { width: 24px; height: 24px; }
  :focus-visible { outline: 3px solid #1d4ed8; outline-offset: 2px; }
`;

export default function SoundPage() {
  return (
    <main>
      <style>{CSS}</style>
      <h1>Sound</h1>
      <h2>Music</h2>
      <div class="row">
        <For each={TRACKS}>
          {(track) => (
            <button type="button" onClick={() => playMusic(track)}>
              {track}
            </button>
          )}
        </For>
        <button type="button" onClick={() => playMusic(null)}>
          stop
        </button>
      </div>
      <div class="row">
        <For each={TEMPOS}>
          {(tempo) => (
            <button type="button" onClick={() => setTempo(tempo)}>
              {tempo} bpm
            </button>
          )}
        </For>
        <label>
          <input type="checkbox" onChange={(e) => duckMusic(e.currentTarget.checked)} />
          Nenek helps
        </label>
      </div>
      <h2>Effects</h2>
      <div class="row">
        <For each={EFFECT_IDS}>
          {(id) => (
            <For each={VARIANTS[id] ?? [undefined]}>
              {(variant) => (
                <button type="button" onClick={() => play(id, variant)}>
                  {id} {variant}
                </button>
              )}
            </For>
          )}
        </For>
      </div>
      <h2>Map</h2>
      <div class="row">
        <For each={["cluck", "cheep"] as const}>
          {(id) => (
            <button type="button" onClick={() => play(id)}>
              {id}
            </button>
          )}
        </For>
      </div>
      <h2>Bakery</h2>
      <div class="row">
        <For each={["tray", "slide", "box"] as const}>
          {(id) => (
            <button type="button" onClick={() => play(id)}>
              {id}
            </button>
          )}
        </For>
        <For each={[0, 1, 2]}>
          {(tier) => (
            <button type="button" onClick={() => play("tier", tier)}>
              tier {tier}
            </button>
          )}
        </For>
      </div>
      <h2>Market</h2>
      <div class="row">
        <button type="button" onClick={() => play("drawer")}>
          drawer
        </button>
        <For each={VALUES}>
          {(value) => (
            <button type="button" onClick={() => play("coin", value)}>
              coin {value}
            </button>
          )}
        </For>
        <For each={["hello", "bye"] as const}>
          {(id) => (
            <For each={MARKET_VOICES}>
              {(who) => (
                <button type="button" onClick={() => play(id, who)}>
                  {id} {who}
                </button>
              )}
            </For>
          )}
        </For>
      </div>
      <h2>Minimarket</h2>
      <div class="row">
        <For each={["scan", "nofind", "belt", "shelf"] as const}>
          {(id) => (
            <button type="button" onClick={() => play(id)}>
              {id}
            </button>
          )}
        </For>
        <For each={["hello", "bye"] as const}>
          {(id) => (
            <For each={MINIMARKET_VOICES}>
              {(who) => (
                <button type="button" onClick={() => play(id, who)}>
                  {id} {who}
                </button>
              )}
            </For>
          )}
        </For>
      </div>
      <h2>Hypermarket</h2>
      <div class="row">
        <For each={["free", "speaker", "rush", "heavy"] as const}>
          {(id) => (
            <button type="button" onClick={() => play(id)}>
              {id}
            </button>
          )}
        </For>
        <For each={["hello", "bye"] as const}>
          {(id) => (
            <For each={HYPERMARKET_VOICES}>
              {(who) => (
                <button type="button" onClick={() => play(id, who)}>
                  {id} {who}
                </button>
              )}
            </For>
          )}
        </For>
      </div>
      <h2>Branches</h2>
      <div class="row">
        <For each={["cloth", "ticket", "bus"] as const}>
          {(id) => (
            <button type="button" onClick={() => play(id)}>
              {id}
            </button>
          )}
        </For>
        <For each={["hello", "bye"] as const}>
          {(id) => (
            <For each={BRANCH_VOICES}>
              {(who) => (
                <button type="button" onClick={() => play(id, who)}>
                  {id} {who}
                </button>
              )}
            </For>
          )}
        </For>
      </div>
      <div class="row">
        <label>
          <input type="checkbox" checked onChange={(e) => setEffects(e.currentTarget.checked)} />
          Effects
        </label>
        <label>
          <input type="checkbox" checked onChange={(e) => setMusic(e.currentTarget.checked)} />
          Music
        </label>
      </div>
    </main>
  );
}
