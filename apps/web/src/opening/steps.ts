import { tapGuard } from "../ui/guard";

// The taps of a story of `count` lines. `show` gets the line to show next, counted from 0.
export function storySteps(count: number, show: (at: number) => void, onDone: () => void) {
  let at = 0;
  // A new guard for each line, so a double tap does not skip one that nobody saw. None for the end:
  // App drops a screen that is on its way at any other tap, so the second tap must ask for it again.
  let guard = tapGuard();
  return {
    next: () =>
      guard(() => {
        if (at + 1 === count) {
          return onDone();
        }
        guard = tapGuard();
        show(++at);
      })(),
    skip: () => guard(onDone)(),
  };
}
