import { worldStars } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createEffect, createSignal, Match, onSettled, Switch } from "solid-js";
import { MapScreen } from "./map/MapScreen";
import { save } from "./save/app";
import { setEffects, setMusic } from "./sound/sound";
import { TitleScreen } from "./title/TitleScreen";

// A screen downloaded on its own, and kept here once it is in.
type LazyScreen<T> = {
  readonly load: () => Promise<T>;
  module?: T;
};
const lazyScreen = <T,>(load: () => Promise<T>): LazyScreen<T> => ({ load });
const openingScreen = lazyScreen(() => import("./opening/OpeningScreen"));
const choosingScreen = lazyScreen(() => import("./title/ChoosePlayerScreen"));
// A shift, its results and the renderer.
const playScreen = lazyScreen(() => import("./shift/Play"));

type Screen = "title" | "opening" | "choosing" | "map" | StageId;

// The game: the title, the opening, the choice of a child, the map, or one stage being played.
// There is no router and no history.
export function App() {
  const [screen, setScreen] = createSignal<Screen>("title");
  const data = () => save.state().data;
  const stage = () => {
    const shown = screen();
    return shown === "title" || shown === "opening" || shown === "choosing" || shown === "map"
      ? undefined
      : shown;
  };

  // Every tap and closed card, so that a slow download opens its screen only if neither came after.
  let taps = 0;
  const count = () => void taps++;

  // The screen before stays until the download is in. After a failed one, the next tap tries again.
  const open = <T,>(lazy: LazyScreen<T>, next: Screen) => {
    const asked = taps;
    void lazy.load().then(
      (loaded) => {
        lazy.module = loaded;
        if (taps === asked) setScreen(next);
      },
      () => {},
    );
  };
  const tell = () => open(openingScreen, "opening");
  const choose = () => open(choosingScreen, "choosing");

  // The sound graph follows the save, from the first moment on.
  createEffect(
    () => data().settings,
    ({ sound, music }) => {
      setEffects(sound);
      setMusic(music);
    },
  );

  onSettled(() => {
    // Fetched before they are asked for, so that nobody waits for them.
    void choosingScreen.load().catch(() => {});
    void playScreen.load().catch(() => {});
    if (!data().player) void openingScreen.load().catch(() => {});
    // Capture runs before the button's own handler, so the tap that asks is already counted.
    addEventListener("click", count, true);
    // Escape and Android Back close a card without a click. `close` does not bubble.
    addEventListener("close", count, true);
    return () => {
      removeEventListener("click", count, true);
      removeEventListener("close", count, true);
    };
  });

  return (
    <Switch>
      <Match when={screen() === "title"}>
        <TitleScreen onPlay={() => (data().player ? setScreen("map") : tell())} />
      </Match>
      <Match when={screen() === "opening" && openingScreen.module} keyed>
        {(loaded: NonNullable<typeof openingScreen.module>) => (
          <loaded.OpeningScreen onDone={choose} />
        )}
      </Match>
      <Match when={screen() === "choosing" && choosingScreen.module} keyed>
        {(loaded: NonNullable<typeof choosingScreen.module>) => (
          <loaded.ChoosePlayerScreen
            player={data().player}
            onChoose={(player) => {
              save.setPlayer(player);
              setScreen("map");
            }}
            onBack={data().player ? () => setScreen("map") : undefined}
            onStory={data().player ? tell : undefined}
          />
        )}
      </Match>
      <Match when={screen() === "map"}>
        <MapScreen
          progress={data().progress}
          // Only a player with a child gets here.
          player={data().player ?? "bimo"}
          onStart={(stage) => open(playScreen, stage)}
          onPlayer={choose}
          onTitle={() => setScreen("title")}
        />
      </Match>
      <Match when={stage()} keyed>
        {(stage: StageId) => {
          // Only `open` shows a stage, and it does so once the download is in.
          const { Play } = playScreen.module!;
          return (
            <Play
              stage={stage}
              options={{
                players: "solo",
                timer: data().settings.timer,
                patient: false,
                // The one stage of World 1 that teaches something new, until it has a star.
                guided: stage === "1-1" && !data().progress[stage],
              }}
              fails={data().failsInARow[stage] ?? 0}
              saved={worldStars(data().progress)}
              onFinish={(outcome) => save.finishShift(stage, outcome)}
              onMap={() => setScreen("map")}
            />
          );
        }}
      </Match>
    </Switch>
  );
}
