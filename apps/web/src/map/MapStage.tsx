import { m } from "../paraglide/messages.js";
import { Layers } from "../ui/layers";
import { stageLayers } from "./art";
import type { MapSpot } from "./stages";

// One stage of the map, with its best result. A locked one cannot be tapped.
export function MapStage(props: MapSpot & { left: number; top: number; onTap: () => void }) {
  const label = () => {
    const { stage, stars, gold, state } = props;
    if (state === "locked") {
      return m.map_stage_locked({ stage });
    }
    if (state === "next") {
      return m.map_stage_next({ stage });
    }
    return gold ? m.map_stage_gold({ stage, stars }) : m.map_stage_played({ stage, stars });
  };

  return (
    <button
      type="button"
      class={["lm lm-spot map-stage", `map-stage-${props.state}`]}
      style={{ left: `${props.left}px`, top: `${props.top}px` }}
      aria-label={label()}
      disabled={props.state === "locked"}
      onClick={() => props.onTap()}
    >
      <Layers layers={stageLayers(props)} />
      <span class="map-stage-number">{props.stage}</span>
    </button>
  );
}
