import type { Element } from "solid-js";

export function Button(props: { children: Element; onClick?: () => void; disabled?: boolean }) {
  return (
    <button
      type="button"
      class="lm lm-button"
      disabled={props.disabled}
      onClick={() => props.onClick?.()}
    >
      {props.children}
    </button>
  );
}
