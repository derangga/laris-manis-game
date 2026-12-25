// The log of a playtest, only for `?playtest=1`. It lives in memory, so a reload deletes it.
import type { Outcome } from "@laris/game/progress";
import type { StageId } from "@laris/game/stages";

// Nothing about the child or the device may be added here.
export type PlaytestEvent =
  | {
      readonly event: "start";
      readonly stage: StageId;
      readonly seed: number;
      readonly timer: boolean;
      // The first customer is helped and has no clock.
      readonly guided: boolean;
      // What Nenek changed for this shift.
      readonly help: "noTimer" | "patient" | undefined;
    }
  | {
      readonly event: "sum";
      readonly customer: number;
      readonly prices: ReadonlyArray<number>;
      readonly total: number;
    }
  | {
      readonly event: "answer";
      readonly customer: number;
      readonly prices: ReadonlyArray<number>;
      readonly total: number;
      readonly answer: number;
      readonly try: number;
      readonly right: boolean;
    }
  // A customer chosen from two queues.
  | { readonly event: "pick"; readonly customer: number }
  // A tray that did not fit in the box. `try` counts them for this customer.
  | { readonly event: "pack"; readonly customer: number; readonly try: number }
  // The change given. `answer` is the sum of the tray, and `paid - total` was due.
  | {
      readonly event: "change";
      readonly customer: number;
      readonly prices: ReadonlyArray<number>;
      readonly total: number;
      readonly paid: number;
      readonly answer: number;
      readonly try: number;
      readonly right: boolean;
    }
  | ({ readonly event: "end"; readonly target: number } & Outcome)
  // Left in the pause, or the timer switched off there.
  | { readonly event: "peta" | "ulangi" | "timerOff" };

// `time` is in seconds since the page opened.
export type Row = PlaytestEvent & { readonly time: number };

export const playtest = new URLSearchParams(location.search).get("playtest") === "1";

export const events: Array<Row> = [];

export function record(event: PlaytestEvent) {
  if (playtest) {
    events.push({ ...event, time: performance.now() / 1000 });
  }
}
