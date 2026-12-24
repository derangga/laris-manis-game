import { play } from "../sound/sound";

// A tap that was meant for the screen before may land this soon after a new one appears.
const GUARD_MS = 600;

// Call it when a screen or a card appears. Its buttons then ignore the taps of that first moment.
export function tapGuard() {
  const shownAt = performance.now();
  return (action: () => void) => () => {
    if (performance.now() - shownAt < GUARD_MS) {
      return;
    }
    play("tap");
    action();
  };
}
