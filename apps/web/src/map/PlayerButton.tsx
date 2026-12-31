import { m } from "../paraglide/messages.js";
import type { Player } from "../save/check";
import bimo from "../title/bimo-waiting.webp";
import tala from "../title/tala-waiting.webp";
import { NAMES } from "../ui/names";

// The face of the chosen child, which opens the choice again.
export function PlayerButton(props: { player: Player; onClick: () => void }) {
  return (
    <button
      type="button"
      class="lm lm-player-face map-face"
      aria-label={m.change_player({ name: NAMES[props.player]() })}
      onClick={() => props.onClick()}
    >
      <span
        class={["map-face-village", `map-face-${props.player}`]}
        style={{ "background-image": `url("${props.player === "bimo" ? bimo : tala}")` }}
      />
    </button>
  );
}
