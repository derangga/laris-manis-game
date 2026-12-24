// Keeps the screen on while a shift runs: a child adds prices for long without touching it.
// Without the API (plain HTTP, an older browser) or on a refusal (low battery) it does nothing.
export function createWakeLock(api: Pick<WakeLock, "request"> | undefined) {
  // Counts the calls, so that an answer that comes too late is given back at once.
  let calls = 0;
  let held: WakeLockSentinel | undefined;
  // Rejects when the browser took the lock back already, which is fine.
  const drop = (lock: WakeLockSentinel | undefined) => void lock?.release().catch(() => {});
  const release = () => {
    calls++;
    drop(held);
    held = undefined;
  };
  return {
    release,
    hold() {
      release();
      const call = calls;
      api?.request("screen").then(
        (lock) => {
          if (call === calls) {
            held = lock;
          } else {
            drop(lock);
          }
        },
        () => {},
      );
    },
  };
}
