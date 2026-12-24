export const REST_MS = 30 * 60_000;

// Calls `onDue` after 30 minutes of running time. It counts in memory, from 0 in each visit.
export function createRestTimer(onDue: () => void, now = () => performance.now()) {
  let left = REST_MS;
  let running = false;
  let since = 0;
  let timer: ReturnType<typeof setTimeout> | undefined;

  const start = () => {
    since = now();
    if (left <= 0) {
      return;
    }
    timer = setTimeout(() => {
      left = 0;
      onDue();
    }, left);
  };

  return {
    run(on: boolean) {
      if (on === running) {
        return;
      }
      running = on;
      if (on) {
        return start();
      }
      clearTimeout(timer);
      left -= now() - since;
    },
    restart() {
      clearTimeout(timer);
      left = REST_MS;
      if (running) {
        start();
      }
    },
  };
}
