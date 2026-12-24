import type { Element } from "solid-js";

export function Button(props: {
  children: Element;
  onClick?: () => void;
  disabled?: boolean;
  // The title's Main, the biggest button of the game.
  big?: boolean;
}) {
  return (
    <button
      type="button"
      class={["lm lm-button", { "lm-button-big": props.big }]}
      disabled={props.disabled}
      onClick={() => props.onClick?.()}
    >
      {props.children}
    </button>
  );
}
