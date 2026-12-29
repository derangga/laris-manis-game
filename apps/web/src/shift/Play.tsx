// One stage: a shift, its result, and another shift.
import type { Outcome } from "@laris/game/progress";
import type { ShiftOptions } from "@laris/game/shift";
import { STAGES } from "@laris/game/stages";
import type { StageId } from "@laris/game/stages";
import { createEffect, createSignal, flush, onSettled, Show, untrack } from "solid-js";
import { offer } from "../dev/panel/hooks";
import { record } from "../playtest/playtest";
import { present } from "../present";
import type * as Results from "../result/results";
import { loadSet as loadWorld } from "../world/load";
import type { WorldSet } from "../world/set";
import { ShiftScreen } from "./ShiftScreen";
import { loadView } from "./view";

// A map needs only the set of its world.
export { loadSet as loadMapSet, setFor } from "../world/load";

// For whoever opens a stage: its set and the view of its shift must be in first.
export async function loadSet(stage: StageId): Promise<WorldSet> {
  const [set] = await Promise.all([loadWorld(stage), loadView(stage)]);
  return set;
}

// getRandomValues also works over plain HTTP, as in the phone test.
const newSeed = () => present(crypto.getRandomValues(new Uint32Array(1))[0], "a random seed");

// What Nenek changes for one shift.
type Help = "noTimer" | "patient";
type Round = { readonly seed: number; readonly help?: Help };

const helped = (options: ShiftOptions, help: Help | undefined): ShiftOptions => ({
  ...options,
  ...(help === "noTimer" && { timer: false }),
  ...(help === "patient" && { patient: true }),
});

// The results and Nenek's help, kept here once they are in.
let results: typeof Results | undefined;
const RETRY_MS = 2000;

export function Play(props: {
  stage: StageId;
  options: ShiftOptions;
  // The seed of the first shift, for dev.
  seed?: number | undefined;
  // Runs the game clock faster or slower, for dev.
  speed?: number;
  // Failed shifts in a row on this stage. After onFinish it counts the shift that just ended.
  fails: number;
  // The stars of the stage's world in the save. After onFinish they include the shift that just ended,
  // because #21 saves first.
  saved: number;
  // Called once for each finished shift. True when it earned the badge.
  onFinish: (outcome: Outcome) => boolean;
  onMap: () => void;
  // A stage without 2D could not draw. Absent: to the map.
  onNoPicture?: () => void;
}) {
  const [round, setRound] = createSignal<Round>({ seed: untrack(() => props.seed) ?? newSeed() });
  const [outcome, setOutcome] = createSignal<Outcome>();
  // Saved by `over`, and shown by `end`: between them is the profit report.
  let finished: Outcome | undefined;
  let badgeEarned = false;
  const [asking, setAsking] = createSignal(false);
  const begin = (help: Help | undefined) => {
    finished = undefined;
    setOutcome(undefined);
    setRound({ seed: newSeed(), ...(help && { help }) });
  };
  const next = (help?: Help) => {
    setAsking(false);
    begin(help);
  };
  // A shift left in the pause has no result yet, so its help stays.
  const restart = () => {
    record({ event: "ulangi" });
    begin(round().help);
  };
  // Coba lagi. Without a timer already, there is nothing to offer.
  const tryAgain = () => {
    if (props.fails >= 2 && props.options.timer) {
      setAsking(true);
    } else {
      next();
    }
  };
  const over = (result: Outcome) => {
    if (finished) {
      return;
    }
    finished = result;
    record({ event: "end", ...result, target: STAGES[props.stage].target });
    badgeEarned = props.onFinish(result);
  };
  const end = () => setOutcome(finished);
  // The badge comes before another shift, and it leads to the map.
  const again = () => (badgeEarned ? props.onMap() : next());

  // Downloaded while the first shift is played. The shift stays on the screen until it is in, and a
  // failed download is tried again after a short wait and at the next tap.
  const [ready, setReady] = createSignal(results);
  onSettled(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    let gone = false;
    const stop = () => {
      clearTimeout(timer);
      removeEventListener("click", load, true);
    };
    const load = () => {
      stop();
      void import("../result/results").then(
        (loaded) => {
          results = loaded;
          if (!gone) {
            setReady(loaded);
          }
        },
        () => {
          if (gone) {
            return;
          }
          timer = setTimeout(load, RETRY_MS);
          addEventListener("click", load, true);
        },
      );
    };
    if (!results) {
      load();
    }
    return () => {
      gone = true;
      stop();
    };
  });

  if (import.meta.env.DEV) {
    const finish = (asked: Outcome) => {
      over(asked);
      end();
      // The shift leaves the screen now, so it cannot also end by itself and be saved twice.
      flush();
    };
    createEffect(
      () => ({ seed: round().seed, over: outcome() }),
      ({ seed, over }) => {
        if (over) {
          return;
        }
        return offer({ play: { stage: props.stage, seed, finish } });
      },
    );
  }

  return (
    <>
      <Show when={!(ready() && outcome()) && round()} keyed>
        {(shift: Round) => {
          // Before the screen, which records its first sum.
          untrack(() =>
            record({
              event: "start",
              stage: props.stage,
              seed: shift.seed,
              timer: helped(props.options, shift.help).timer,
              guided: !!props.options.guided,
              help: shift.help,
            }),
          );
          return (
            <ShiftScreen
              stage={props.stage}
              options={helped(props.options, shift.help)}
              seed={shift.seed}
              speed={props.speed ?? 1}
              onOver={over}
              onEnd={end}
              // The same seed and help, on a fresh canvas.
              onNoSolid={() => setRound({ ...shift })}
              onNoPicture={() => (props.onNoPicture ?? props.onMap)()}
              // In the report the shift is saved, so it starts as from the results.
              onRestart={() => (finished ? again() : restart())}
              onMap={() => {
                record({ event: "peta" });
                props.onMap();
              }}
            />
          );
        }}
      </Show>
      <Show when={ready()} keyed>
        {({ ClosedScreen, ResultScreen, HelpDialog }) => (
          <>
            <Show when={outcome()} keyed>
              {(outcome: Outcome) => (
                <Show
                  when={outcome.stars > 0}
                  fallback={
                    <ClosedScreen
                      stage={props.stage}
                      outcome={outcome}
                      saved={props.saved}
                      onRetry={tryAgain}
                      onMap={() => props.onMap()}
                    />
                  }
                >
                  <ResultScreen
                    stage={props.stage}
                    outcome={outcome}
                    saved={props.saved}
                    onContinue={() => props.onMap()}
                    onRetry={again}
                  />
                </Show>
              )}
            </Show>
            <Show when={asking()}>
              <HelpDialog
                onNoTimer={() => next("noTimer")}
                onPatient={() => next("patient")}
                onNoThanks={() => next()}
                onClose={() => setAsking(false)}
              />
            </Show>
          </>
        )}
      </Show>
    </>
  );
}
