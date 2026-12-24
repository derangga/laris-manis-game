import { worldStars } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal, Show } from "solid-js";
import { MapScreen } from "./map/MapScreen";
import { save } from "./save/app";
import { Play } from "./shift/Play";

// The game: the map, or one stage being played. There is no router and no history.
export function App() {
  const [playing, setPlaying] = createSignal<StageId>();
  const data = () => save.state().data;

  return (
    <Show
      when={playing()}
      keyed
      fallback={
        <MapScreen
          progress={data().progress}
          // #22 lets the child choose.
          player={data().player ?? "bimo"}
          onStart={(stage) => setPlaying(stage)}
        />
      }
    >
      {(stage: StageId) => (
        <Play
          stage={stage}
          options={{
            players: "solo",
            timer: data().settings.timer,
            patient: false,
            guided: false,
          }}
          saved={worldStars(data().progress)}
          onFinish={(outcome) => save.finishShift(stage, outcome)}
          onMap={() => setPlaying(undefined)}
        />
      )}
    </Show>
  );
}
