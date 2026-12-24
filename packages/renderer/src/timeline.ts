// One number that moves to a target. Times and durations share one unit.
export type Track = {
  from: number;
  to: number;
  start: number;
  duration: number;
  readonly ease: (t: number) => number;
};

export function createTrack(value: number, ease: Track["ease"]): Track {
  return { from: value, to: value, start: 0, duration: 0, ease };
}

export function valueAt({ from, to, start, duration, ease }: Track, time: number): number {
  if (time >= start + duration) {
    return to;
  }
  return from + (to - from) * ease(Math.max(0, (time - start) / duration));
}

// Starts from the value the track has at `time`, so a movement can be interrupted at any moment.
export function moveTo(track: Track, to: number, time: number, duration: number): void {
  track.from = valueAt(track, time);
  track.to = to;
  track.start = time;
  track.duration = duration;
}
