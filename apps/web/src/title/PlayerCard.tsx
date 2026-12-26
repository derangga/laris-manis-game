// One child to choose, as PlayerCard of the mockup. The whole card is the button.
import { iconCheck } from "@laris/art/screen-icons";
import { Show } from "solid-js";
import type { Element } from "solid-js";
import { Art } from "../art/Art";
import type { Player } from "../save/check";
import { NAMES } from "../ui/names";

export function PlayerCard(props: {
  who: Player;
  chosen: boolean;
  // The card of a wide phone, or of a small one.
  wide: boolean;
  onTap: () => void;
  // The picture of the child.
  children: Element;
}) {
  const width = () => (props.wide ? 214 : 186);

  return (
    <button
      type="button"
      class={["lm lm-player", `choose-${props.who}`, { "lm-player-on": props.chosen }]}
      style={{ width: `${width()}px`, height: `${props.wide ? 236 : 214}px` }}
      aria-label={NAMES[props.who]()}
      aria-pressed={props.chosen ? "true" : "false"}
      onClick={() => props.onTap()}
    >
      {props.children}
      <span class="lm-player-name choose-name">{NAMES[props.who]()}</span>
      <Show when={props.chosen}>
        <span class="lm-player-check lm-pop">
          <Art
            drawings={[
              {
                ...iconCheck,
                paths: iconCheck.paths.map((path) => ({
                  ...path,
                  ...(path.stroke && { stroke: { ...path.stroke, color: "paper" as const } }),
                })),
              },
            ]}
            style={{ width: "24px", height: "24px" }}
          />
        </span>
      </Show>
    </button>
  );
}
