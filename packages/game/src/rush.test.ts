import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action } from "./apply";
import "./basket";
import "./bread";
import { changeDue, currentLine, customerAt } from "./customer";
import "./branch";
import "./deals";
import { money } from "./money";
import "./queues";
import { createRandom } from "./random";
import { rushOf } from "./rush";
import type { RushState } from "./rush";
import {
  expire,
  isOver,
  nextDeadline,
  patienceLeft,
  pause,
  resume,
  shiftLeft,
  start,
  stopTimer,
} from "./shift";
import type { Seat, Shift, ShiftOptions } from "./shift";
import { STAGES } from "./stages";
import type { StageId } from "./stages";

const timed: ShiftOptions = { players: "solo", timer: true, patient: false, guided: false };

// The one thing to do with this customer. `off` is added to a sum, to get it wrong.
function move(shift: Shift, off = 0): [Seat, Action] {
  const { customer } = shift;
  if (customer.phase === "paying") {
    return ["money", { kind: "takeMoney" }];
  }
  if (customer.phase === "change") {
    let left: number = changeDue(customer);
    const pieces = [20, 10, 5, 2, 1].flatMap((piece) => {
      const times = Math.floor(left / piece);
      left -= times * piece;
      return Array.from({ length: times }, () => money(piece));
    });
    return ["money", { kind: "giveChange", pieces }];
  }
  const item = customer.items.findIndex(({ revealed }) => !revealed);
  if (item >= 0) {
    return ["items", { kind: "reveal", item }];
  }
  const amount = money(currentLine(customer).answer + off);
  return ["money", { kind: "enterTotal", amount }];
}

function step(shift: Shift, now: number): Shift {
  const result = apply(shift, ...move(shift), now);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

function serve(shift: Shift, now: number): Shift {
  let next = shift;
  while (next.customer.phase !== "leaving") {
    next = step(next, now);
  }
  return next;
}

const at = (shift: Shift, now: number): Shift => expire(shift, now).shift;

// Customer 1 is served at 10 s, so customer 2 steps up at 12 s.
const arrival = (options = timed): Shift => at(serve(start("5-3", options, 1, 0), 10_000), 12_000);

test("the last sum of customer 1: soon", () => {
  let shift = start("5-3", timed, 1, 0);
  const states = [rushOf(shift)];
  while (shift.customer.phase === "asking") {
    shift = step(shift, 1000);
    states.push(rushOf(shift));
  }
  // Three scans, then three sums, and the third is the last one.
  expect(states).toEqual(["before", "before", "before", "before", "before", "soon", "soon"]);
});

test("customer 2 arrives: Serbu!, time stands still, and taps do nothing", () => {
  const shift = arrival();
  expect([shift.index, rushOf(shift), shift.startingUntil]).toEqual([1, "starting", 13_800]);
  expect(nextDeadline(shift)).toBe(13_800);
  for (const now of [12_000, 13_000, 13_799]) {
    expect([shiftLeft(shift, now), patienceLeft(shift, now)]).toEqual([168_000, 1]);
  }
  expect(shift.clock).toEqual({ kind: "running", endsAt: 181_800 });
  expect(shift.wait).toEqual({ kind: "patience", endsAt: 64_800 });
  for (const off of [0, 1]) {
    expect(apply(shift, ...move(shift, off), 13_000)).toEqual({ ok: false, error: "wrongMoment" });
  }
  expect(shift.wrongFirstTries).toBe(0);
  const started = at(shift, 13_800);
  expect([started.startingUntil, rushOf(started), nextDeadline(started)]).toEqual([
    undefined,
    "now",
    64_800,
  ]);
  expect([shiftLeft(started, 14_800), patienceLeft(started, 38_800)]).toEqual([167_000, 0.5]);
  expect(apply(shift, ...move(shift), 13_800).ok).toBe(true);
  // A timer that jumps over the whole of it changes nothing.
  const served = serve(start("5-3", timed, 1, 0), 10_000);
  expect(at(served, 20_000)).toEqual(started);
});

test("customers 2 and 3: two items, 50 seconds, and no gap between them", () => {
  const second = at(arrival(), 13_800);
  const gone = serve(second, 20_000);
  expect([rushOf(gone), nextDeadline(gone)]).toEqual(["now", 20_000]);
  const third = at(gone, 20_000);
  expect([third.index, rushOf(third), third.startingUntil, nextDeadline(third)]).toEqual([
    2,
    "now",
    undefined,
    71_000,
  ]);
  expect([second.customer.items.length, third.customer.items.length]).toEqual([2, 2]);
  expect([patienceLeft(second, 38_800), patienceLeft(third, 45_000)]).toEqual([0.5, 0.5]);
});

test("customer 4 arrives: over, with the usual gap, patience and order", () => {
  const third = at(serve(at(arrival(), 13_800), 20_000), 20_000);
  const gone = serve(third, 30_000);
  expect([rushOf(gone), nextDeadline(gone)]).toEqual(["now", 32_000]);
  const fourth = at(gone, 32_000);
  expect([fourth.index, rushOf(fourth), fourth.customer.items.length]).toEqual([3, "over", 3]);
  expect(nextDeadline(fourth)).toBe(108_000);
});

test("customer 1 gives up, and the rush starts with customer 2", () => {
  const gone = at(start("5-3", timed, 1, 0), 76_000);
  expect([gone.customer.phase, rushOf(gone), nextDeadline(gone)]).toEqual([
    "gaveUp",
    "soon",
    78_000,
  ]);
  const next = at(gone, 78_000);
  expect([next.index, rushOf(next), next.startingUntil]).toEqual([1, "starting", 79_800]);
});

test("a pause in Serbu! gives the rest of it, also with the timer switched off", () => {
  let shift = pause(arrival(), 12_500);
  expect(nextDeadline(shift)).toBeNull();
  expect([shiftLeft(shift, 1e9), patienceLeft(shift, 1e9), rushOf(shift)]).toEqual([
    168_000,
    1,
    "starting",
  ]);
  shift = resume(shift, 20_000);
  expect(nextDeadline(shift)).toBe(21_300);
  shift = stopTimer(pause(shift, 21_000), 25_000);
  expect([shift.startingUntil, rushOf(shift)]).toEqual([21_300, "starting"]);
  shift = resume(shift, 30_000);
  expect(nextDeadline(shift)).toBe(30_300);
  expect(apply(shift, ...move(shift), 30_299).ok).toBe(false);
  expect(apply(shift, ...move(shift), 30_300).ok).toBe(true);
});

test("no timer: the same orders, states and 1.8 seconds", () => {
  const shift = arrival({ ...timed, timer: false });
  expect([rushOf(shift), shift.customer.items.length, nextDeadline(shift)]).toEqual([
    "starting",
    2,
    13_800,
  ]);
  const started = at(shift, 13_800);
  expect([rushOf(started), nextDeadline(started)]).toEqual(["now", null]);
  expect(nextDeadline(serve(started, 20_000))).toBe(20_000);
});

test("patient: the 50 seconds are 75", () => {
  const shift = at(arrival({ ...timed, patient: true }), 13_800);
  expect(nextDeadline(shift)).toBe(13_800 + 75_000 + 1000);
});

test("an arrival due at 0:00 does not happen, so then there is no rush", () => {
  const paying = step(start("5-3", timed, 1, 0), 0);
  let shift = paying;
  while (shift.customer.phase !== "paying") {
    shift = step(shift, 0);
  }
  shift = at(serve(shift, 178_000), 1e9);
  expect([shift.index, shift.startingUntil, isOver(shift)]).toEqual([0, undefined, true]);
});

test("no other stage has a rush", () => {
  for (const stage of Object.keys(STAGES) as Array<StageId>) {
    if (stage !== "5-3") {
      expect(rushOf(start(stage, timed, 1, 0))).toBeUndefined();
      expect([0, 1, 2].filter((index) => customerAt(stage, 1, index).rush)).toEqual([]);
    }
  }
});

// The shift as it would be after `by` milliseconds of pauses.
function moved(shift: Shift, by: number): Shift {
  const { clock, wait, startingUntil } = shift;
  const later = { ...wait };
  if (later.kind === "patience") {
    Object.assign(later, { endsAt: later.endsAt + by });
  }
  if (later.kind === "arrival") {
    Object.assign(later, { at: later.at + by });
  }
  return {
    ...shift,
    clock: clock.kind === "running" ? { ...clock, endsAt: clock.endsAt + by } : clock,
    wait: later,
    ...(startingUntil !== undefined && { startingUntil: startingUntil + by }),
  };
}

// One seeded 5-3 shift of a random player. With `pauses`, the same one is paused now and then.
function play(seed: number, pauses: boolean) {
  const random = createRandom(seed, 0);
  const pauseRandom = createRandom(seed, 1);
  const options = { ...timed, patient: random([0, 1]) > 0, guided: random([0, 2]) === 0 };
  let shift = start("5-3", options, seed, 0);
  let now = 0;
  let paused = 0;
  let pausedInRush = 0;
  const states: Array<RushState | undefined> = [];
  const rushed = new Set<number>();
  const seen: Array<unknown> = [];
  const look = () => {
    if (rushOf(shift) !== states.at(-1)) {
      states.push(rushOf(shift));
    }
    if (shift.customer.rush) {
      rushed.add(shift.index);
    }
  };
  // Every deadline on the way is looked at, so no state is jumped over.
  const wait = (ms: number) => {
    now += ms;
    for (let next = nextDeadline(shift); next !== null && next <= now + paused;) {
      shift = at(shift, next);
      look();
      next = nextDeadline(shift);
    }
  };
  look();
  for (let n = 0; n < 200 && !isOver(shift); n++) {
    // Sometimes long enough for a customer to give up.
    const ms = random([0, 15]) === 0 ? random([0, 90_000]) : random([0, 2500]);
    const before = random([0, ms]);
    wait(before);
    const off = random([0, 30]) === 0;
    const length = pauseRandom([0, 200_000]);
    // The draw is made in both runs, as the timer can be switched off during a pause.
    if (pauses && pauseRandom([0, 2]) === 0) {
      shift = pause(shift, now + paused);
      pausedInRush += shift.startingUntil === undefined ? 0 : 1;
      shift = off ? stopTimer(shift, now + paused) : shift;
      shift = resume(shift, now + paused + length);
      paused += length;
    } else if (off) {
      shift = stopTimer(shift, now + paused);
    }
    look();
    wait(ms - before);
    const result = apply(shift, ...move(shift, random([0, 4]) === 0 ? 1 : 0), now + paused);
    shift = result.ok ? result.value.shift : at(shift, now + paused);
    look();
    seen.push({
      shift: moved(shift, -paused),
      left: shiftLeft(shift, now + paused),
      patience: patienceLeft(shift, now + paused),
    });
  }
  return { seen, states, rushed: [...rushed], pausedInRush };
}

test("2,000 random shifts: one rush, in order, whatever the pauses", () => {
  const ORDER: ReadonlyArray<RushState> = ["before", "soon", "starting", "now", "over"];
  let whole = 0;
  let pausedInRush = 0;
  for (let seed = 0; seed < 2000; seed++) {
    const plain = play(seed, false);
    const stopped = play(seed, true);
    expect({ seed, ...stopped, pausedInRush: 0 }).toEqual({ seed, ...plain });
    // Cut short only when 0:00 came first.
    expect({ seed, states: plain.states }).toEqual({
      seed,
      states: ORDER.slice(0, plain.states.length),
    });
    expect([[], [1], [1, 2]]).toContainEqual(plain.rushed);
    whole += plain.states.length === ORDER.length ? 1 : 0;
    pausedInRush += stopped.pausedInRush;
  }
  expect(whole).toBeGreaterThan(1500);
  expect(pausedInRush).toBeGreaterThan(100);
});
