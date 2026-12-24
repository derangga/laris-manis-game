import type { Element } from "solid-js";

/** What a customer says. The tail points down and left, at the speaker. */
export function SpeechBubble(props: { children: Element; maxWidth?: number }) {
  return (
    <div
      class="lm lm-speech"
      style={{ "max-width": props.maxWidth === undefined ? undefined : `${props.maxWidth}px` }}
      aria-live="polite"
    >
      <svg class="lm-tail" viewBox="0 0 20 20" width="20" height="20" aria-hidden="true">
        <path
          d="M19 2L2 16L19 15"
          fill="var(--paper)"
          stroke="var(--ink)"
          stroke-width="3"
          stroke-linejoin="round"
        />
      </svg>
      {props.children}
    </div>
  );
}
