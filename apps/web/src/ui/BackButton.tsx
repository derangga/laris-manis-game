import { iconBack } from "@laris/art/screen-icons";
import { Art } from "../art/Art";

// The way back, in the screen's upper left corner.
export function BackButton(props: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      class="lm lm-quiet lm-quiet-icon lm-back"
      aria-label={props.label}
      onClick={() => props.onClick()}
    >
      <Art drawings={[iconBack]} style={{ width: "26px", height: "26px" }} />
    </button>
  );
}
