// The gate to a world that is not built, as SoonMapScreen of the mockup. Only the last built world's
// map can show it, so it comes with that world's set.
import { nenek } from "@laris/art/nenek";
import type { JSX } from "@solidjs/web";
import { createSignal, onSettled, Show } from "solid-js";
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import type { SpeechBubble } from "../ui/SpeechBubble";

export function SoonGate(props: {
  spot: JSX.CSSProperties;
  wide: boolean;
  // Nenek's words about the world.
  line: () => string;
  // From the map: imported here it would leave the entry and become a chunk of its own.
  bubble: typeof SpeechBubble;
}) {
  const press = tapGuard();
  const [shown, setShown] = createSignal(false);

  return (
    <>
      <div class="map-gate" style={props.spot}>
        <button
          type="button"
          class="lm lm-soon-gate"
          aria-label={m.gate_soon_label()}
          onClick={press(() => setShown(true))}
        >
          {m.gate_soon()}
        </button>
      </div>
      {/* Always here, so a screen reader hears the words that come into it. */}
      <div aria-live="polite">
        <Show when={shown()}>
          <NenekSays
            wide={props.wide}
            bubble={props.bubble}
            line={props.line}
            onHide={() => setShown(false)}
          />
        </Show>
      </div>
    </>
  );
}

// Nenek and her words, until the next tap anywhere. That tap does nothing else.
function NenekSays(props: {
  wide: boolean;
  bubble: typeof SpeechBubble;
  line: () => string;
  onHide: () => void;
}) {
  // A double tap on the sign must not hide her at once.
  const hide = tapGuard()(() => props.onHide());
  // Caught before it reaches a button. Enter and Space on a button are clicks too.
  const tap = (event: Event) => {
    event.preventDefault();
    event.stopPropagation();
    hide();
  };
  const key = (event: KeyboardEvent) => {
    if (event.key === "Escape") {
      props.onHide();
    }
  };
  onSettled(() => {
    addEventListener("click", tap, true);
    addEventListener("keydown", key);
    return () => {
      removeEventListener("click", tap, true);
      removeEventListener("keydown", key);
    };
  });

  return (
    <>
      <div class="map-nenek" style={{ left: `${props.wide ? 20 : 12}px` }}>
        <div class="lm-breathe map-nenek-art">
          <Layers layers={[at([nenek], 0, 0, 1.04)]} />
        </div>
      </div>
      <div class="map-says lm-narrow" style={{ left: `${props.wide ? 130 : 122}px` }}>
        <props.bubble speaker="nenek">{props.line()}</props.bubble>
      </div>
    </>
  );
}
