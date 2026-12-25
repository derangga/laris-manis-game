// How the screens tell the dev panel what it can do now. The game calls these only in DEV. One pure
// createSignal, not destructured, is all that runs at the top, or the build would keep it.
import type { Outcome } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";
import { createSignal } from "solid-js";

export type Offers = {
  // A shift that can be finished.
  readonly play?:
    | {
        readonly stage: StageId;
        readonly seed: number;
        readonly finish: (outcome: Outcome) => void;
      }
    | undefined;
  // Types the amount that `answer` makes of the right total.
  readonly fill?: ((answer: (total: number) => number) => void) | undefined;
  // Gives the change that `answer` makes of the right one, if change is due.
  readonly change?: ((answer: (due: number) => number) => void) | undefined;
  readonly mapShown?: boolean | undefined;
  // For this visit only: a reload closes the stages again.
  readonly allOpen?: boolean | undefined;
};

const signal = /* @__PURE__ */ createSignal<Offers>({}, { ownedWrite: true });

export const offers = () => signal[0]();

// Returns what takes the offer back.
export function offer(made: Offers) {
  signal[1]((all) => ({ ...all, ...made }));
  return () => {
    const back = Object.fromEntries(Object.keys(made).map((key) => [key, undefined]));
    signal[1]((all) => ({ ...all, ...back }));
  };
}
