import { nextDeadline, type Shift } from "@laris/game/shift";

// The one game clock, for the rules and for every animation. All times are in milliseconds.
export function createClock(speed: number) {
  return {
    speed,
    now: () => performance.now() * speed,
    // The time of an animation frame, on this clock.
    at: (frameTime: number) => frameTime * speed,
  };
}

// One timer for the next deadline of the shift. Set it again after every change.
export function createDeadline(
  clock: Pick<ReturnType<typeof createClock>, "now" | "speed">,
  onDeadline: () => void,
) {
  let timeout: ReturnType<typeof setTimeout> | undefined;
  const stop = () => clearTimeout(timeout);
  return {
    stop,
    set(shift: Shift) {
      stop();
      const at = nextDeadline(shift);
      if (at === null) return;
      timeout = setTimeout(onDeadline, Math.ceil(Math.max(0, at - clock.now()) / clock.speed));
    },
  };
}
