import { expect, test } from "bun:test";
import { apply, DRAWER } from "./apply";
import type { Action } from "./apply";
import "./basket";
import "./branch";
import { nextTray } from "./bread";
import { changeDue, currentLine, totalOf } from "./customer";
import type { Customer } from "./customer";
import "./deals";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import { frontPatience } from "./queues";
import { createRandom } from "./random";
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
const untimed: ShiftOptions = { ...timed, timer: false };
const STAGE_IDS = Object.keys(STAGES) as Array<StageId>;

function send(shift: Shift, seat: Seat, action: Action, now: number): Shift {
  const result = apply(shift, seat, action, now);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

function payUp(shift: Shift, now: number): Shift {
  let boxed = shift;
  while (boxed.customer.phase === "packing") {
    const tray = present(nextTray(boxed.customer), "a tray");
    boxed = send(boxed, "items", { kind: "fillBox", tray }, now);
  }
  let ready = boxed.customer.items.reduce(
    (next, _, item) => send(next, "items", { kind: "reveal", item }, now),
    boxed,
  );
  const { missing, items } = ready.customer;
  if (missing) {
    const wanted = items[missing.item]?.kind;
    const item = missing.shelf.findIndex(({ kind }) => kind === wanted);
    ready = send(ready, "items", { kind: "openShelf" }, now);
    ready = send(ready, "items", { kind: "lookUp", item }, now);
  }
  while (ready.customer.phase === "asking") {
    const amount = currentLine(ready.customer).answer;
    ready = send(ready, "money", { kind: "enterTotal", amount }, now);
  }
  return ready;
}

// Right change, in the largest pieces.
function changeFor(customer: Customer): Action {
  const pieces: Array<Money> = [];
  let left: number = changeDue(customer);
  for (const piece of DRAWER.toReversed()) {
    while (left >= piece) {
      pieces.push(piece);
      left -= piece;
    }
  }
  return { kind: "giveChange", pieces };
}

function serve(shift: Shift, now: number): Shift {
  // With two queues, the left one first.
  const picked =
    shift.customer.phase === "choosing"
      ? send(shift, "items", { kind: "pickQueue", queue: 0 }, now)
      : shift;
  const taken = send(payUp(picked, now), "money", { kind: "takeMoney" }, now);
  return taken.customer.phase === "change"
    ? send(taken, "money", changeFor(taken.customer), now)
    : taken;
}

// Fires the next deadline exactly on time.
function tick(shift: Shift): [Shift, number] {
  const at = nextDeadline(shift)!;
  return [expire(shift, at).shift, at];
}

for (const stage of STAGE_IDS) {
  test(`${stage}: a full shift`, () => {
    let shift = start(stage, timed, 1, 0);
    let now = 0;
    while (!isOver(shift)) {
      // "Serbu!" is waited out.
      const busy = ["choosing", "packing", "asking"].includes(shift.customer.phase);
      if (busy && shift.startingUntil === undefined) {
        now += 10_000;
        shift = serve(shift, now);
      } else {
        [shift, now] = tick(shift);
      }
    }
    expect(shift.served).toBeGreaterThanOrEqual(STAGES[stage].target);
    expect(now).toBeGreaterThanOrEqual(120_000);
    expect(nextDeadline(shift)).toBeNull();
    expect(apply(shift, "money", { kind: "takeMoney" }, now)).toEqual({
      ok: false,
      error: "wrongMoment",
    });
  }, 1000);
}

test("a customer gives up 1 second after the meter looks empty", () => {
  const shift = start("1-1", timed, 1, 0);
  expect(nextDeadline(shift)).toBe(46_000);
  expect(patienceLeft(shift, 22_500)).toBe(0.5);
  expect(patienceLeft(shift, 45_500)).toBe(0);
  expect(expire(shift, 45_999).shift.customer.phase).toBe("asking");
  // The tap in the extra second still counts.
  expect(serve(shift, 45_999).served).toBe(1);
  const gone = expire(shift, 46_000).shift;
  expect([gone.customer.phase, gone.served, patienceLeft(gone, 46_000)]).toEqual(["gaveUp", 0, 0]);
  expect(nextDeadline(gone)).toBe(48_000);
  expect(apply(shift, "money", { kind: "takeMoney" }, 46_000).ok).toBe(false);
  const [next] = tick(gone);
  expect([next.index, next.customer.phase, nextDeadline(next)]).toEqual([1, "asking", 94_000]);
});

test("a right total stops patience", () => {
  const paying = payUp(start("1-1", timed, 1, 0), 9000);
  expect(patienceLeft(paying, 100_000)).toBe(0.8);
  expect(nextDeadline(paying)).toBe(120_000);
});

test("a customer who waits for change at 0:00 is served, and then the shift is over", () => {
  for (const options of [timed, untimed, { ...timed, guided: true }]) {
    const paying = payUp(start("2-1", options, 1, 0), 1000);
    const waiting = send(paying, "money", { kind: "takeMoney" }, 1000);
    expect([waiting.customer.phase, waiting.served, patienceLeft(waiting, 1e9)]).toEqual([
      "change",
      0,
      patienceLeft(paying, 1000),
    ]);
    // Only the timed shift has a clock running here. The others never reach 0:00 by waiting.
    const late = expire(waiting, 1e9).shift;
    expect(late.customer).toEqual(waiting.customer);
    expect(isOver(late)).toBe(false);
    const done = send(late, "money", changeFor(late.customer), 1e9);
    expect([done.served, done.customer.phase]).toEqual([1, "leaving"]);
    expect(isOver(done)).toBe(options === timed);
    expect(apply(done, "money", changeFor(late.customer), 1e9).ok).toBe(false);
  }
});

test("1-3 has no arrival gap, but the leaving customer is still seen", () => {
  const gone = serve(start("1-3", timed, 1, 0), 5000);
  expect([gone.customer.phase, gone.index, nextDeadline(gone)]).toEqual(["leaving", 0, 5000]);
  expect(tick(gone)[0].index).toBe(1);
});

test("at 0:00 the customer being served stays, and then the shift is over", () => {
  let shift = serve(start("1-4", timed, 1, 0), 60_000);
  [shift] = tick(shift);
  const late = expire(shift, 120_000).shift;
  expect([isOver(late), shiftLeft(late, 120_000), nextDeadline(late)]).toEqual([false, 0, 138_000]);
  const served = serve(late, 130_000);
  expect([isOver(served), served.served]).toEqual([true, 2]);
  const stopped = stopTimer(late, 121_000);
  expect([nextDeadline(stopped), patienceLeft(stopped, 0)]).toEqual([null, null]);
  expect(isOver(serve(stopped, 500_000))).toBe(true);
});

test("nobody being served at 0:00 ends the shift at once", () => {
  const shift = serve(start("1-1", timed, 1, 0), 0);
  const [next] = tick(shift);
  const between = serve(next, 119_000);
  expect(nextDeadline(between)).toBe(120_000);
  expect(isOver(expire(between, 120_000).shift)).toBe(true);
});

test("a late timer gives the same result as an exact one", () => {
  for (const stage of STAGE_IDS) {
    let exact = start(stage, timed, 3, 0);
    while (nextDeadline(exact) !== null) {
      [exact] = tick(exact);
    }
    expect(expire(start(stage, timed, 3, 0), 1e9).shift).toEqual(exact);
    expect(isOver(exact)).toBe(true);
  }
});

test("no-timer mode ends after target + 2 customers", () => {
  let shift = start("1-1", untimed, 1, 0);
  expect([shiftLeft(shift, 0), patienceLeft(shift, 0), nextDeadline(shift)]).toEqual([
    null,
    null,
    null,
  ]);
  let came = 1;
  for (; ; came++) {
    shift = serve(shift, 0);
    if (isOver(shift)) {
      break;
    }
    expect(nextDeadline(shift)).toBe(2000);
    [shift] = tick(shift);
  }
  expect(came).toBe(6);
});

test("stopTimer() before the limit, and after it", () => {
  const early = stopTimer(start("1-1", timed, 1, 0), 10_000);
  expect([nextDeadline(early), shiftLeft(early, 0)]).toEqual([null, null]);
  let before = early;
  while (!isOver(before)) {
    before = serve(before, 10_000);
    if (!isOver(before)) {
      [before] = tick(before);
    }
  }
  expect(before.index).toBe(5);

  // Eight customers: past the limit of 6.
  let shift = start("1-1", timed, 1, 0);
  let now = 0;
  for (let n = 0; n < 7; n++) {
    shift = serve(shift, now);
    [shift, now] = tick(shift);
  }
  const asking = stopTimer(shift, now);
  expect(asking.index).toBe(7);
  expect(isOver(serve(asking, now))).toBe(true);
  // With the next one on the way, nobody comes anymore.
  expect(isOver(stopTimer(serve(shift, now), now))).toBe(true);
});

test("patient: x 1.5, rounded up to whole seconds", () => {
  const shift = start("1-3", { ...timed, patient: true }, 1, 0);
  expect([nextDeadline(shift), shiftLeft(shift, 0)]).toEqual([54_000, 180_000]);
});

test("guided: time stands still until the first customer leaves", () => {
  const shift = start("1-1", { ...timed, guided: true }, 1, 0);
  expect([nextDeadline(shift), shiftLeft(shift, 1e6), patienceLeft(shift, 1e6)]).toEqual([
    null,
    120_000,
    1,
  ]);
  const gone = serve(shift, 500_000);
  expect([nextDeadline(gone), shiftLeft(gone, 500_000)]).toEqual([502_000, 120_000]);
  expect(nextDeadline(tick(gone)[0])).toBe(548_000);
});

test("a paused shift stands still", () => {
  const paused = pause(start("1-1", timed, 1, 0), 9000);
  expect(pause(paused, 20_000)).toBe(paused);
  expect(nextDeadline(paused)).toBeNull();
  expect(expire(paused, 1e9).shift).toBe(paused);
  expect([patienceLeft(paused, 1e9), shiftLeft(paused, 1e9)]).toEqual([0.8, 111_000]);
  expect(apply(paused, "items", { kind: "reveal", item: 0 }, 9000)).toEqual({
    ok: false,
    error: "wrongMoment",
  });
  expect(nextDeadline(stopTimer(paused, 10_000))).toBeNull();
  const running = resume(paused, 14_000);
  expect(nextDeadline(running)).toBe(51_000);
  expect(resume(running, 99_000)).toBe(running);
});

// The one thing on screen to do with this customer.
function move(customer: Customer, hidden: number, amount: Money): [Seat, Action] {
  if (customer.phase === "paying") {
    return ["money", { kind: "takeMoney" }];
  }
  if (customer.phase === "change") {
    return ["money", changeFor(customer)];
  }
  if (hidden >= 0) {
    return ["items", { kind: "reveal", item: hidden }];
  }
  return ["money", { kind: "enterTotal", amount }];
}

// What to do about a missing price, or undefined to go on as with every price known. A tap beside
// the shelf is tried too.
function shelfMove({ phase, missing }: Customer, tap: number): [Seat, Action] | undefined {
  if (phase !== "asking" || !missing?.noPrice) {
    return undefined;
  }
  if (!missing.open) {
    return tap < 5 ? ["items", { kind: "openShelf" }] : undefined;
  }
  return tap < 7 ? ["items", { kind: "lookUp", item: tap }] : ["items", { kind: "closeShelf" }];
}

type Seen = { readonly customer: Customer; readonly [key: string]: unknown };

// One seeded game of random taps and waits. With `pauses`, the same game is paused now and then,
// and every later moment moves by the time spent paused. Returns what the screen saw.
function play(seed: number, pauses: boolean, stages = STAGE_IDS): Array<Seen> {
  const random = createRandom(seed, 0);
  const pauseRandom = createRandom(seed, 1);
  const stage = stages[random([0, stages.length - 1])]!;
  const options = {
    ...timed,
    timer: random([0, 4]) > 0,
    patient: random([0, 1]) > 0,
    guided: random([0, 2]) === 0,
  };
  let shift = start(stage, options, seed, 0);
  let now = 0;
  let paused = 0;
  const seen: Array<Seen> = [];
  for (let step = 0; step < 300 && !isOver(shift); step++) {
    const wait = random([0, 3]) === 0 ? random([0, 60_000]) : random([0, 3000]);
    if (pauses) {
      // Several pauses in one shift, each between the last moment and the next one.
      if (pauseRandom([0, 2]) === 0) {
        const at = now + paused + pauseRandom([0, wait]);
        const length = pauseRandom([0, 200_000]);
        const stopped = pause(shift, at);
        expect(nextDeadline(stopped)).toBeNull();
        shift = resume(stopped, at + length);
        paused += length;
      }
    }
    now += wait;
    const at = now + paused;
    const choice = random([0, 20]);
    let result: string | undefined;
    // Rarer with two queues, so that their timed states are reached.
    if (choice === 0 && (!shift.queues || random([0, 9]) === 0)) {
      shift = stopTimer(shift, at);
    } else if (choice < 5) {
      shift = expire(shift, at).shift;
    } else {
      // Chosen from what is on screen. apply() still gets the shift with its late timer.
      const { customer } = expire(shift, at).shift;
      const { items } = customer;
      const hidden = items.findIndex((item) => !item.revealed);
      const answer = customer.phase === "asking" ? currentLine(customer).answer : totalOf(items);
      const amount = money(answer + (random([0, 3]) === 0 ? 1 : 0));
      const [seat, action]: [Seat, Action] =
        customer.phase === "choosing"
          ? ["items", { kind: "pickQueue", queue: random([0, 1]) > 0 ? 1 : 0 }]
          : ((customer.missing && shelfMove(customer, random([0, 9]))) ??
            move(customer, hidden, amount));
      const applied = apply(shift, seat, action, at);
      if (applied.ok) {
        shift = applied.value.shift;
      } else {
        result = applied.error;
        shift = expire(shift, at).shift;
      }
    }
    const { index, customer, served, wrongFirstTries } = shift;
    seen.push({
      result,
      index,
      customer,
      served,
      wrongFirstTries,
      over: isOver(shift),
      patience: patienceLeft(shift, at),
      fronts: shift.queues?.fronts.map((front) => front?.index),
      others: [frontPatience(shift, 0, at), frontPatience(shift, 1, at)],
      clock: shiftLeft(shift, at),
    });
  }
  return seen;
}

test("a pause of any length, at any moment, gives the same result as no pause", () => {
  for (let seed = 0; seed < 500; seed++) {
    expect({ seed, seen: play(seed, true) }).toEqual({ seed, seen: play(seed, false) });
  }
});

test("the same with two queues, in 4-3 and 4-4", () => {
  const shelf = new Set<string>();
  for (let seed = 0; seed < 500; seed++) {
    const run = (pauses: boolean) => play(seed, pauses, ["4-3", "4-4"]);
    const seen = run(false);
    expect({ seed, seen: run(true) }).toEqual({ seed, seen });
    for (const { customer } of seen) {
      const { missing } = customer;
      if (missing) {
        shelf.add(`${missing.open} ${Math.min(missing.wrong, 1)}`);
      }
    }
  }
  // The random player did open it, close it and tap wrong on it.
  expect(shelf.size).toBe(4);
});
