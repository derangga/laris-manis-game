import type { Element } from "solid-js";

/**
 * What a character says. The tail points down, at the speaker: left for a customer, right for
 * Nenek. The screen announces the words, because a bubble comes and goes.
 */
export function SpeechBubble(props: {
  children: Element;
  maxWidth?: number;
  speaker?: "customer" | "nenek";
}) {
  const nenek = () => props.speaker === "nenek";
  return (
    <div
      class={["lm lm-speech", { "lm-hint": nenek() }]}
      style={{ "max-width": props.maxWidth === undefined ? undefined : `${props.maxWidth}px` }}
    >
      <svg class="lm-tail" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        <path
          d={nenek() ? "M1 2L18 16L1 15" : "M19 2L2 16L19 15"}
          fill={nenek() ? "var(--cream)" : "var(--paper)"}
          stroke="var(--ink)"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </svg>
      {props.children}
    </div>
  );
}
