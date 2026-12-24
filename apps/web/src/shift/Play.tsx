// One stage: a shift, its result, and another shift.
import type { Outcome } from "@laris/game/progress";
import type { ShiftOptions } from "@laris/game/shift";
import type { StageId } from "@laris/game/stages";
import { createEffect, createSignal, flush, Show, untrack } from "solid-js";
import { offer } from "../dev/panel/hooks";
import { ClosedScreen } from "../result/ClosedScreen";
import { ResultScreen } from "../result/ResultScreen";
import { ShiftScreen } from "./ShiftScreen";

// getRandomValues also works over plain HTTP, as in the phone test.
const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]!;

type Round = { readonly seed: number; readonly outcome?: Outcome };

export function Play(props: {
  stage: StageId;
  options: ShiftOptions;
  // The seed of the first shift, for dev.
  seed?: number | undefined;
  // Runs the game clock faster or slower, for dev.
  speed?: number;
  // The World 1 stars in the save. After onFinish they include the shift that just ended,
  // because #21 saves first.
  saved: number;
  // Called once for each finished shift.
  onFinish: (outcome: Outcome) => void;
  onMap: () => void;
}) {
  const [round, setRound] = createSignal<Round>({ seed: untrack(() => props.seed) ?? newSeed() });
  const retry = () => {
    setRound({ seed: newSeed() });
  };
  const end = (outcome: Outcome) => {
    props.onFinish(outcome);
    setRound((shift) => ({ ...shift, outcome }));
  };
  if (import.meta.env.DEV) {
    createEffect(
      () => round(),
      ({ seed, outcome }) => {
        if (outcome) return;
        const finish = (asked: Outcome) => {
          end(asked);
          // The shift leaves the screen now, so it cannot also end by itself and be saved twice.
          flush();
        };
        return offer({ play: { stage: props.stage, seed, finish } });
      },
    );
  }

  return (
    <>
      <Show when={!round().outcome && round()} keyed>
        {(shift: Round) => (
          <ShiftScreen
            stage={props.stage}
            options={props.options}
            seed={shift.seed}
            speed={props.speed ?? 1}
            onEnd={end}
            onRestart={retry}
            onMap={() => props.onMap()}
          />
        )}
      </Show>
      <Show when={round().outcome} keyed>
        {(outcome: Outcome) => (
          <Show
            when={outcome.stars > 0}
            fallback={
              <ClosedScreen
                stage={props.stage}
                outcome={outcome}
                saved={props.saved}
                onRetry={retry}
                onMap={() => props.onMap()}
              />
            }
          >
            <ResultScreen
              stage={props.stage}
              outcome={outcome}
              saved={props.saved}
              onContinue={() => props.onMap()}
              onRetry={retry}
            />
          </Show>
        )}
      </Show>
    </>
  );
}
