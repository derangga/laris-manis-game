import { afterAll, afterEach, describe, expect, spyOn, test } from "bun:test";
import { expire, patienceLeft, shiftLeft, start, stopTimer } from "@laris/game/shift";
import { createClock, createDeadline } from "./clock";

const options = { players: "solo", timer: true, patient: false, guided: false } as const;
const spy = spyOn(globalThis, "setTimeout");
afterEach(() => spy.mockClear());
const stopped = () => false;

describe("createDeadline", () => {
  const shift = start("1-3", options, 42, 0);
  const waits = () => spy.mock.calls.map(([, wait]) => wait);

  test("waits for the next deadline, divided by the speed", () => {
    const deadlines = [1, 8].map((speed) =>
      createDeadline({ now: () => 0, speed, stopped }, () => {}),
    );
    for (const deadline of deadlines) {
      deadline.set(shift);
    }
    // 35 seconds of patience and 1 of grace.
    expect(waits()).toEqual([36_000, 4500]);
    for (const deadline of deadlines) {
      deadline.stop();
    }
  });

  test("never waits below zero for deadlines that all passed", () => {
    const deadline = createDeadline({ now: () => 500_000, speed: 8, stopped }, () => {});
    deadline.set(shift);
    deadline.set(expire(shift, 500_000).shift);
    // Everything is handled at once, and nothing is left to wait for.
    expect(waits()).toEqual([0]);
    deadline.stop();
  });

  test("waits only for what is left once the timer stops", () => {
    const deadline = createDeadline({ now: () => 1000, speed: 1, stopped }, () => {});
    deadline.set(stopTimer(shift, 1000));
    expect(waits()).toEqual([]);
  });
});

describe("createClock", () => {
  const real = spyOn(performance, "now");
  afterAll(() => real.mockRestore());
  const after = (time: number) => real.mockReturnValue(time);

  test("leaves out the time it stood, every time, on every speed", () => {
    for (const speed of [1, 4]) {
      after(1000);
      const clock = createClock(speed);
      after(3000);
      clock.stop();
      after(9000);
      // A second stop does not start the standing over.
      clock.stop();
      expect([clock.now(), clock.at(8999)]).toEqual([3000 * speed, 3000 * speed]);
      after(63_000);
      clock.go();
      clock.go();
      expect(clock.now()).toBe(3000 * speed);
      // A frame that began before go() does not run backwards.
      expect(clock.at(62_990)).toBe(3000 * speed);
      after(64_000);
      clock.stop();
      after(100_000);
      clock.go();
      after(100_500);
      expect([clock.now(), clock.at(100_500)]).toEqual([4500 * speed, 4500 * speed]);
    }
  });

  test("keeps the deadline and what the screen shows in step", () => {
    after(0);
    const clock = createClock(2);
    const shift = start("1-3", options, 42, clock.now());
    const deadline = createDeadline(clock, () => {});
    const seen = () => [shiftLeft(shift, clock.now()), patienceLeft(shift, clock.now())];
    after(1000);
    const before = seen();
    clock.stop();
    deadline.set(shift);
    expect(spy).not.toHaveBeenCalled();
    after(61_000);
    expect(seen()).toEqual(before);
    clock.go();
    deadline.set(shift);
    // 36 seconds of game time, 2 of them used, at twice the speed.
    expect(spy.mock.calls.map(([, wait]) => wait)).toEqual([17_000]);
    expect(seen()).toEqual(before);
    deadline.stop();
  });
});
