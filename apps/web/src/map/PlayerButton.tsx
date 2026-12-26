import { avatar } from "@laris/art/cousins";
import { Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import type { Player } from "../save/check";
import bimo from "../title/bimo-waiting.webp";
import tala from "../title/tala-waiting.webp";
import { NAMES } from "../ui/names";

// The face of the chosen child, which opens the choice again.
export function PlayerButton(props: {
  player: Player;
  // The map has the look of the village.
  village: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      class="lm lm-player-face map-face"
      aria-label={m.change_player({ name: NAMES[props.player]() })}
      onClick={() => props.onClick()}
    >
      <Show
        when={props.village}
        fallback={
          <Art drawings={avatar(props.player, 48)} style={{ width: "48px", height: "48px" }} />
        }
      >
        <span
          class={["map-face-village", `map-face-${props.player}`]}
          style={{ "background-image": `url("${props.player === "bimo" ? bimo : tala}")` }}
        />
      </Show>
    </button>
  );
}
