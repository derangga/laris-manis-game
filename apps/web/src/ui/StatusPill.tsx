import { Show } from "solid-js";
import type { Element } from "solid-js";

export function StatusPill(props: {
  icon: "bag" | "clock";
  /** The full sentence for a screen reader. */
  label: string;
  children: Element;
}) {
  return (
    <div
      class={["lm lm-pill", { "lm-pill-clock": props.icon === "clock" }]}
      role="img"
      aria-label={props.label}
    >
      <Show
        when={props.icon === "bag"}
        fallback={
          <svg
            viewBox="0 0 18 18"
            width="18"
            height="18"
            fill="none"
            stroke="var(--ink)"
            stroke-width="2.4"
            stroke-linecap="round"
            aria-hidden="true"
          >
            <circle cx="9" cy="9" r="7.5" />
            <path d="M9 5V9L12 11" />
          </svg>
        }
      >
        <svg viewBox="0 0 18 20" width="18" height="20" aria-hidden="true">
          <path d="M2 6H16L17 19H1Z" fill="var(--red)" />
          <path d="M5 8V5A4 4 0 0 1 13 5V8" fill="none" stroke="var(--ink)" stroke-width="2" />
        </svg>
      </Show>
      <span>{props.children}</span>
    </div>
  );
}
