import type { Drawing } from "@laris/art/format";
import { Show } from "solid-js";
import { Art } from "../art/Art";

// The button beside the red one.
export function QuietButton(props: { icon?: Drawing; children: string; onClick: () => void }) {
  return (
    <button type="button" class="lm lm-quiet" onClick={() => props.onClick()}>
      <Show when={props.icon}>
        {(icon) => <Art drawings={[icon()]} style={{ width: "22px", height: "22px" }} />}
      </Show>
      <span>{props.children}</span>
    </button>
  );
}
