import type { Element } from "solid-js";

export type Speaker = "nenek" | "bimo" | "tala" | "customer";

/**
 * What a character says, in cream for Nenek and in white for everyone else. The tail points down, at
 * the speaker: without `tail`, right for Nenek and left for the others. The screen announces the
 * words, because a bubble comes and goes.
 */
export function SpeechBubble(props: {
  children: Element;
  maxWidth?: number;
  speaker?: Speaker;
  tail?: "left" | "right";
}) {
  const nenek = () => props.speaker === "nenek";
  const right = () => (props.tail ? props.tail === "right" : nenek());
  return (
    <div
      class={["lm lm-speech", { "lm-hint": nenek() }]}
      style={{ "max-width": props.maxWidth === undefined ? undefined : `${props.maxWidth}px` }}
    >
      <svg
        class={["lm-tail", { "lm-tail-right": right() }]}
        viewBox="0 0 20 20"
        width="20"
        height="20"
        aria-hidden="true"
      >
        <path
          d={right() ? "M1 2L18 16L1 15" : "M19 2L2 16L19 15"}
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
