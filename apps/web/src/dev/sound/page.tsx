import { For } from "solid-js";
import { EFFECT_IDS, play, setEffects, setMusic } from "../../sound/sound";

const CSS = `
  main { font: 18px system-ui, sans-serif; padding: 16px; }
  .row { display: flex; flex-wrap: wrap; gap: 12px; }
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
      <div class="row">
        <For each={EFFECT_IDS}>
          {(id) => (
            <button type="button" onClick={() => play(id)}>
              {id}
            </button>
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
