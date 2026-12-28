import { afterEach, beforeEach, expect, spyOn, test } from "bun:test";
import type { Line } from "./StoryScreen";
import { storySteps } from "./steps";

let time = 0;
const clock = spyOn(performance, "now");
beforeEach(() => {
  time = 0;
  clock.mockImplementation(() => time);
});
afterEach(() => clock.mockReset());

// A scene of six lines on two pictures, which no player sees.
const LINES = [1, 1, 1, 2, 2, 2].map((picture, i): Line<number> => ({
  text: () => `${i}`,
  breaks: [[], []],
  picture,
  place: () => ({}),
}));

const story = (lines = LINES.length) => {
  const shown = [0];
  let done = 0;
  const steps = storySteps(
    lines,
    (at) => shown.push(at),
    () => done++,
  );
  return { ...steps, shown, done: () => done };
};

test("six lines on two pictures play from start to end", () => {
  const { next, shown, done } = story();
  for (let i = 0; i < LINES.length; i++) {
    time += 700;
    next();
  }
  expect(shown.map((at) => LINES[at]?.picture)).toEqual([1, 1, 1, 2, 2, 2]);
  expect(shown).toEqual([0, 1, 2, 3, 4, 5]);
  expect(done()).toBe(1);
});

// Every order of 6 taps and pauses, in a story short enough to end.
test("no order of taps skips a line or ends the story before its last one", () => {
  const MOVES = ["next", "skip", "soon", "later"] as const;
  for (let order = 0; order < MOVES.length ** 6; order++) {
    time = 0;
    const { next, skip, shown, done } = story(3);
    let since = 0;
    for (let i = 0; i < 6; i++) {
      const move = MOVES[Math.floor(order / MOVES.length ** i) % MOVES.length];
      if (move === "soon" || move === "later") {
        time += move === "soon" ? 100 : 700;
        continue;
      }
      const [lines, ends] = [shown.length, done()];
      const due = time - since >= 600;
      const onward = due && move === "next" && lines < 3;
      (move === "next" ? next : skip)();
      expect(shown.length).toBe(lines + (onward ? 1 : 0));
      expect(done()).toBe(ends + (due && !onward ? 1 : 0));
      if (onward) {
        since = time;
      }
    }
    expect(shown).toEqual(shown.map((_, i) => i));
  }
});
