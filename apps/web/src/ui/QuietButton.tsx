import type { Drawing } from "@laris/art/format";
import { Art } from "../art/Art";

// The button beside the red one, with its icon.
export function QuietButton(props: { icon: Drawing; children: string; onClick: () => void }) {
  return (
    <button type="button" class="lm lm-quiet" onClick={() => props.onClick()}>
      <Art drawings={[props.icon]} style={{ width: "22px", height: "22px" }} />
      <span>{props.children}</span>
    </button>
  );
}
