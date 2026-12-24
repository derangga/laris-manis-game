import { worldStars } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal, Match, onSettled, Switch } from "solid-js";
import { MapScreen } from "./map/MapScreen";
import { save } from "./save/app";
import { Play } from "./shift/Play";
import { TitleScreen } from "./title/TitleScreen";

const loadChoosing = () => import("./title/ChoosePlayerScreen");

// The game: the title, the choice of a child, the map, or one stage being played. There is no
// router and no history.
export function App() {
  const [screen, setScreen] = createSignal<"title" | "choosing" | "map" | StageId>("title");
  const data = () => save.state().data;
  const stage = () => {
    const shown = screen();
    return shown === "title" || shown === "choosing" || shown === "map" ? undefined : shown;
  };
  // The choosing screen is downloaded on its own, and set before it is shown.
  let choosing: Awaited<ReturnType<typeof loadChoosing>> | undefined;

  // Every tap, so that a slow download opens the choice only if nothing was tapped after it.
  let taps = 0;
  const count = () => void taps++;

  // The screen before stays until the download is in. After a failed one, the next tap tries again.
  const choose = () => {
    const asked = taps;
    void loadChoosing().then(
      (loaded) => {
        choosing = loaded;
        if (taps === asked) setScreen("choosing");
      },
      () => {},
    );
  };

  onSettled(() => {
    // Fetched before it is asked for, so that nobody waits for it.
    void loadChoosing().catch(() => {});
    // Capture runs before the button's own handler, so the tap that asks is already counted.
    addEventListener("click", count, true);
    return () => removeEventListener("click", count, true);
  });

  return (
    <Switch>
      <Match when={screen() === "title"}>
        <TitleScreen onPlay={() => (data().player ? setScreen("map") : choose())} />
      </Match>
      <Match when={screen() === "choosing" && choosing} keyed>
        {(loaded: Awaited<ReturnType<typeof loadChoosing>>) => (
          <loaded.ChoosePlayerScreen
            player={data().player}
            onChoose={(player) => {
              save.setPlayer(player);
              setScreen("map");
            }}
            onBack={data().player ? () => setScreen("map") : undefined}
          />
        )}
      </Match>
      <Match when={screen() === "map"}>
        <MapScreen
          progress={data().progress}
          // Only a player with a child gets here.
          player={data().player ?? "bimo"}
          onStart={(stage) => setScreen(stage)}
          onPlayer={choose}
          onTitle={() => setScreen("title")}
        />
      </Match>
      <Match when={stage()} keyed>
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
            onMap={() => setScreen("map")}
          />
        )}
      </Match>
    </Switch>
  );
}
