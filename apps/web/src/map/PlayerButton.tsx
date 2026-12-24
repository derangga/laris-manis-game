import { avatar } from "@laris/art/cousins";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import type { Player } from "../save/check";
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
      <Art drawings={avatar(props.player, 48)} style={{ width: "48px", height: "48px" }} />
    </button>
  );
}
