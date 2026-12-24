// The way to the market, at the end of the road, as MapScreen and SoonMapScreen of the mockup.
import { nenek } from "@laris/art/nenek";
import { iconLock } from "@laris/art/screen-icons";
import { star } from "@laris/art/stars";
import type { Gate } from "@laris/game/progress";
import { createSignal, onSettled, Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { at, Layers } from "../ui/layers";
import { SpeechBubble } from "../ui/SpeechBubble";

// The lock is ink, and the gate's sign is dark.
const PALE_LOCK = {
  ...iconLock,
  paths: iconLock.paths.map((path) => ({
    ...path,
    ...(path.fill && { fill: "paper" as const }),
    ...(path.stroke && { stroke: { ...path.stroke, color: "paper" as const } }),
  })),
};

export function MapGate(props: {
  state: Gate;
  place: { x: (x: number) => number; y: (y: number) => number };
  wide: boolean;
}) {
  const press = tapGuard();
  const [shown, setShown] = createSignal(false);

  return (
    <Show
      when={props.state === "open"}
      fallback={
        <div
          class="map-gate"
          style={{ left: `${props.place.x(692) - 58}px`, top: `${props.place.y(70)}px` }}
          role="img"
          aria-label={props.state === "locked" ? m.gate_market_label() : m.gate_boss_label()}
        >
          <div class="lm-gate-locked">
            <Art drawings={[PALE_LOCK]} style={{ width: "18px", height: "18px" }} />
            <span>{m.gate_market()}</span>
          </div>
          <Show
            when={props.state === "locked"}
            fallback={<div class="lm-gate-note">{m.gate_boss()}</div>}
          >
            <div class="lm-gate-note lm-gate-stars">
              <Art drawings={[star(22)]} style={{ width: "22px", height: "22px" }} />
              <span>6</span>
            </div>
          </Show>
        </div>
      }
    >
      {/* Centered on the gate, but never past the right edge of a small phone. */}
      <div
        class="map-soon"
        style={{
          left: `min(${props.place.x(692) - 73}px, 100% - 154px)`,
          top: `${props.place.y(70)}px`,
        }}
      >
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
          <NenekSays wide={props.wide} onHide={() => setShown(false)} />
        </Show>
      </div>
    </Show>
  );
}

// Nenek and her words, until the next tap anywhere. That tap does nothing else.
function NenekSays(props: { wide: boolean; onHide: () => void }) {
  // A double tap on the sign must not hide her at once.
  const hide = tapGuard()(() => props.onHide());
  onSettled(() => {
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
        <SpeechBubble speaker="nenek">{m.gate_soon_nenek()}</SpeechBubble>
      </div>
    </>
  );
}
