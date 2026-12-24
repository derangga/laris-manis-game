import { createSignal, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { play } from "../sound/sound";
import "./pause.css";

// Real time, whatever the speed of the game clock.
const NUMBER_MS = 800;

// 3, 2, 1 before a shift goes on. Unmounting it stops it, so the next one starts at 3.
export function Countdown(props: { onDone: () => void }) {
  const [count, setCount] = createSignal(3);
  onSettled(() => {
    let left = 3;
    // One knock with each number, so a pause stops the rest.
    play("count", 0);
    const interval = setInterval(() => {
      left -= 1;
      // 3 is the higher knock, for go.
      play("count", 3 - left);
      if (left > 0) {
        return setCount(left);
      }
      clearInterval(interval);
      props.onDone();
    }, NUMBER_MS);
    return () => clearInterval(interval);
  });

  return (
    <div class="shift-countdown">
      {/* A new element for each number, so each one pops. */}
      <Show when={count()} keyed>
        {(shown: number) => (
          <div class="shift-count lm-pop" aria-hidden="true">
            {shown}
          </div>
        )}
      </Show>
      <div class="shift-ready">{m.countdown_ready()}</div>
    </div>
  );
}
