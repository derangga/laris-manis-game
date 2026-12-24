import { afterEach, describe, expect, spyOn, test } from "bun:test";
import { expire, start, stopTimer } from "@laris/game/shift";
import { createDeadline } from "./clock";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;
const spy = spyOn(globalThis, "setTimeout");
afterEach(() => spy.mockClear());

describe("createDeadline", () => {
  const shift = start("1-3", options, 42, 0);
  const waits = () => spy.mock.calls.map(([, wait]) => wait);

  test("waits for the next deadline, divided by the speed", () => {
    const deadlines = [1, 8].map((speed) => createDeadline({ now: () => 0, speed }, () => {}));
    for (const deadline of deadlines) deadline.set(shift);
    // 35 seconds of patience and 1 of grace.
    expect(waits()).toEqual([36_000, 4500]);
    for (const deadline of deadlines) deadline.stop();
  });

  test("never waits below zero for deadlines that all passed", () => {
    const deadline = createDeadline({ now: () => 500_000, speed: 8 }, () => {});
    deadline.set(shift);
    deadline.set(expire(shift, 500_000).shift);
    // Everything is handled at once, and nothing is left to wait for.
    expect(waits()).toEqual([0]);
    deadline.stop();
  });

  test("waits only for what is left once the timer stops", () => {
    const deadline = createDeadline({ now: () => 1000, speed: 1 }, () => {});
    deadline.set(stopTimer(shift, 1000));
    expect(waits()).toEqual([]);
  });
});
