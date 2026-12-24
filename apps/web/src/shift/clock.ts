import { nextDeadline } from "@laris/game/shift";
import type { Shift } from "@laris/game/shift";

// The one game clock, for the rules and for every animation. All times are in milliseconds.
// The solo game stops it instead of calling pause() on the shift, because that holds the animations too.
export function createClock(speed: number) {
  // In real time.
  let stoppedAt: number | undefined;
  let stood = 0;
  let wentAt = 0;
  // The time of an animation frame, on this clock. A frame's time can be from before go().
  const at = (frameTime: number) => ((stoppedAt ?? Math.max(frameTime, wentAt)) - stood) * speed;
  return {
    speed,
    now: () => at(performance.now()),
    at,
    stopped: () => stoppedAt !== undefined,
    stop() {
      stoppedAt ??= performance.now();
    },
    go() {
      if (stoppedAt === undefined) {
        return;
      }
      wentAt = performance.now();
      stood += wentAt - stoppedAt;
      stoppedAt = undefined;
    },
  };
}

// One timer for the next deadline of the shift. Set it again after every change, and after the
// clock stops or goes on. While the clock stands there is no timer.
export function createDeadline(
  clock: Pick<ReturnType<typeof createClock>, "now" | "speed" | "stopped">,
  onDeadline: () => void,
) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const stop = () => clearTimeout(timeout);
  return {
    stop,
    set(shift: Shift) {
      stop();
      const at = nextDeadline(shift);
      if (at === null || clock.stopped()) {
        return;
      }
      timeout = setTimeout(onDeadline, Math.ceil(Math.max(0, at - clock.now()) / clock.speed));
    },
  };
}
