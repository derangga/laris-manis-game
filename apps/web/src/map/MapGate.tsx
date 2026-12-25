// The way to the next world, at the end of the road, as MapScreen and SoonMapScreen of the mockup.
import { iconLock } from "@laris/art/screen-icons";
import { star } from "@laris/art/stars";
import type { Gate } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { Show } from "solid-js";
import { Art } from "../art/Art";
import { m } from "../paraglide/messages.js";
import { tapGuard } from "../ui/guard";
import { SpeechBubble } from "../ui/SpeechBubble";
import type { WorldMap } from "../world/set";

// The lock is ink, and the gate's sign is dark.
const PALE_LOCK = {
  ...iconLock,
  paths: iconLock.paths.map((path) => ({
    ...path,
    ...(path.fill && { fill: "paper" as const }),
    ...(path.stroke && { stroke: { ...path.stroke, color: "paper" as const } }),
  })),
};

type Soon = NonNullable<WorldMap["gate"]["soon"]>;

export function MapGate(props: {
  state: Gate;
  gate: WorldMap["gate"];
  boss: StageId;
  // Absent while the next world is not built.
  onNext: (() => void) | undefined;
  place: { x: (x: number) => number; y: (y: number) => number };
  wide: boolean;
}) {
  const press = tapGuard();
  const name = () => props.gate.name();
  // Centered on the gate. A button never passes the right edge of a small phone.
  const spot = () => {
    const [width, room] = props.gate.box ?? [150, 154];
    const left = `${props.place.x(props.gate.x) - width / 2}px`;
    const inside = props.state === "open" || props.gate.inside;
    return {
      width: `${width}px`,
      left: inside ? `min(${left}, 100% - ${room}px)` : left,
      top: `${Math.max(60, props.place.y(props.gate.y))}px`,
    };
  };

  return (
    <Show
      when={props.state === "open"}
      fallback={
        <div
          class="map-gate"
          style={spot()}
          role="img"
          aria-label={
            props.state === "locked"
              ? m.gate_locked_label({ name: name() })
              : m.gate_boss_label({ name: name(), stage: props.boss })
          }
        >
          <div class="lm-gate-locked">
            <Art drawings={[PALE_LOCK]} style={{ width: "18px", height: "18px" }} />
            <span>{name()}</span>
          </div>
          <Show
            when={props.state === "locked"}
            fallback={<div class="lm-gate-note">{m.gate_boss({ stage: props.boss })}</div>}
          >
            <div class="lm-gate-note lm-gate-stars">
              <Art drawings={[star(22)]} style={{ width: "22px", height: "22px" }} />
              <span>6</span>
            </div>
          </Show>
        </div>
      }
    >
      <Show
        when={props.onNext}
        fallback={
          <Show when={props.gate.soon} keyed>
            {(soon: Soon) => (
              <soon.Sign spot={spot()} wide={props.wide} bubble={SpeechBubble} line={soon.line} />
            )}
          </Show>
        }
      >
        <div class="map-gate" style={spot()}>
          <button
            type="button"
            class="lm lm-gate"
            aria-label={m.gate_open_label({ name: name() })}
            onClick={press(() => props.onNext?.())}
          >
            <span>{name()}</span>
          </button>
        </div>
      </Show>
    </Show>
  );
}
