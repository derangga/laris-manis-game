import type { Drawing } from "@laris/art/format";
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
  // The face on a map without it, once its drawings are in.
  face: ReadonlyArray<Drawing> | undefined;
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
          <Show when={props.face} keyed>
            {(face: ReadonlyArray<Drawing>) => (
              <Art drawings={face} style={{ width: "48px", height: "48px" }} />
            )}
          </Show>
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
