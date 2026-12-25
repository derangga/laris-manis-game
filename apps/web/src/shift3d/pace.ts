// Tells whether 3D is too slow on this phone, from the real time between its frames.
// shortcut: under 40 frames a second over 5 seconds is a guess, since no phone has been measured.
// Set it from the phone test of /dev/warung-3d.
const WINDOW_MS = 5000;
const SLOWEST_FPS = 40;
// No phone draws this slowly: the page was hidden.
const GAP_MS = 1000;

// `time` is real time in ms. `running` is false while the shift stands, which starts it afresh.
export function createPace() {
  const times: Array<number> = [];
  return (time: number, running: boolean): boolean => {
    if (!running || time - (times.at(-1) ?? time) > GAP_MS) {
      times.length = 0;
    }
    if (!running) {
      return false;
    }
    times.push(time);
    while ((times[1] ?? time) <= time - WINDOW_MS) {
      times.shift();
    }
    const span = time - (times[0] ?? time);
    return span >= WINDOW_MS && ((times.length - 1) * 1000) / span < SLOWEST_FPS;
  };
}
