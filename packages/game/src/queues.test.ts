// The table of "Two queues" in the system design, with 75 seconds of patience and a 3:00 shift.
import { expect, test } from "bun:test";
import { apply, DRAWER } from "./apply";
import type { Action } from "./apply";
import "./basket";
import { changeDue, currentLine, customerAt } from "./customer";
import { money } from "./money";
import { present } from "./present";
import { frontPatience } from "./queues";
import { expire, isOver, nextDeadline, patienceLeft, start, stopTimer } from "./shift";
import type { Seat, Shift, ShiftOptions } from "./shift";

const timed: ShiftOptions = { players: "solo", timer: true, patient: false, guided: false };

function send(shift: Shift, seat: Seat, action: Action, now: number): Shift {
  const result = apply(shift, seat, action, now);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

const open = (options = timed) => start("4-3", options, 1, 0);

const pick = (shift: Shift, queue: 0 | 1, now: number) =>
  send(shift, "items", { kind: "pickQueue", queue }, now);

const scan = (shift: Shift, now: number) =>
  shift.customer.items.reduce(
    (next, _, item) => send(next, "items", { kind: "reveal", item }, now),
    shift,
  );

const answer = (shift: Shift, now: number, off = 0) =>
  send(
    shift,
    "money",
    { kind: "enterTotal", amount: money(currentLine(shift.customer).answer + off) },
    now,
  );

function payUp(shift: Shift, now: number): Shift {
  let next = scan(shift, now);
  while (next.customer.phase === "asking") {
    next = answer(next, now);
  }
  return next;
}

function change(shift: Shift, now: number): Shift {
  let left: number = changeDue(shift.customer);
  const pieces = [];
  for (const piece of DRAWER.toReversed()) {
    while (left >= piece) {
      pieces.push(piece);
      left -= piece;
    }
  }
  return send(shift, "money", { kind: "giveChange", pieces }, now);
}

const serve = (shift: Shift, now: number) =>
  change(send(payUp(shift, now), "money", { kind: "takeMoney" }, now), now);

// Serves the picked customer, and waits out the goodbye.
function done(shift: Shift, now: number): Shift {
  return expire(serve(shift, now), now + 2000).shift;
}

const meters = (shift: Shift, now: number) => [
  patienceLeft(shift, now),
  frontPatience(shift, 0, now),
  frontPatience(shift, 1, now),
];

const fronts = (shift: Shift) => shift.queues?.fronts.map((front) => front?.index ?? null);

test("choosing who is next: nobody is served, and both drop at half speed", () => {
  const shift = open();
  expect([shift.customer.phase, fronts(shift), nextDeadline(shift)]).toEqual([
    "choosing",
    [0, 1],
    151_000,
  ]);
  expect(shift.customer).toEqual({ ...customerAt("4-3", 1, 0), phase: "choosing" });
  expect(meters(shift, 30_000)).toEqual([null, 0.8, 0.8]);
  expect(apply(shift, "items", { kind: "reveal", item: 0 }, 0).ok).toBe(false);
  expect(apply(shift, "money", { kind: "pickQueue", queue: 0 }, 0).ok).toBe(false);
});

test("scanning and solving: normal speed, and half speed for the other", () => {
  const shift = pick(open(), 1, 30_000);
  expect([shift.index, shift.customer.phase, fronts(shift)]).toEqual([1, "asking", [0, null]]);
  expect(meters(shift, 30_000)).toEqual([0.8, 0.8, null]);
  expect(meters(shift, 45_000)).toEqual([0.6, 0.7, null]);
  expect(apply(shift, "items", { kind: "pickQueue", queue: 0 }, 30_000).ok).toBe(false);
  // The same speed again moves no deadline.
  expect(scan(shift, 40_001).queues).toEqual(shift.queues);
});

test("grandma's help stops the other meter until the sum is right", () => {
  const picked = scan(pick(open(), 0, 0), 0);
  const once = answer(picked, 10_000, 1);
  expect(meters(once, 25_000)[2]).toBe(1 - 12_500 / 75_000);
  const helped = answer(once, 15_000, 1);
  expect(meters(helped, 30_000)).toEqual([0.6, null, 0.9]);
  const right = answer(helped, 30_000);
  expect(right.customer.phase).toBe("asking");
  expect(meters(right, 45_000)).toEqual([0.4, null, 0.8]);
});

test("the price shelf stops the other meter, however it closes", () => {
  let shift = start("4-4", timed, 1, 0);
  shift = scan(pick(shift, 0, 0), 0);
  const { item, shelf } = present(shift.customer.missing, "a missing price");
  const right = shelf.findIndex(({ kind }) => kind === shift.customer.items[item]?.kind);
  const opened = send(shift, "items", { kind: "openShelf" }, 15_000);
  expect(meters(opened, 30_000)).toEqual([0.6, null, 0.9]);
  for (const action of [{ kind: "closeShelf" }, { kind: "lookUp", item: right }] as const) {
    const closed = send(opened, "items", action, 30_000);
    expect(meters(closed, 45_000)).toEqual([0.4, null, 0.8]);
  }
  // Giving up with the shelf open: the goodbye stops both, and then they drop again.
  const gone = expire(opened, 76_000).shift;
  expect([gone.customer.phase, frontPatience(gone, 1, 76_000)]).toEqual(["gaveUp", 0.9]);
  expect(apply(gone, "items", { kind: "closeShelf" }, 76_000).ok).toBe(false);
  expect(frontPatience(expire(gone, 78_000).shift, 1, 93_000)).toBe(0.8);
});

test("money and change stop both, and so does the goodbye", () => {
  const paying = payUp(pick(open(), 0, 0), 15_000);
  expect(meters(paying, 60_000)).toEqual([0.8, null, 0.9]);
  const changing = send(paying, "money", { kind: "takeMoney" }, 60_000);
  expect(meters(changing, 90_000)).toEqual([0.8, null, 0.9]);
  const gone = change(changing, 90_000);
  expect([gone.customer.phase, nextDeadline(gone)]).toEqual(["leaving", 92_000]);
  expect(frontPatience(gone, 1, 91_999)).toBe(0.9);
});

test("after the goodbye the queue has its next person, and the number can go down", () => {
  const second = done(pick(open(), 1, 0), 10_000);
  expect([second.customer.phase, fronts(second), second.index]).toEqual(["choosing", [0, 3], 0]);
  expect(meters(second, 12_000)).toEqual([null, 1 - 5000 / 75_000, 1]);
  const third = pick(second, 0, 12_000);
  expect([third.index, third.served, third.queues?.picked]).toEqual([0, 1, 2]);
});

test("a front who runs out leaves at once, and the order goes on", () => {
  const picked = pick(open(), 0, 0);
  // The served customer is waited for, so that only the other one runs out.
  const helped = scan(pick(open(), 0, 70_000), 70_000);
  expect(nextDeadline(helped)).toBe(111_000);
  const choosing = expire(open(), 150_999).shift;
  expect([fronts(choosing), frontPatience(choosing, 0, 150_999)]).toEqual([[0, 1], 0]);
  // The second of grace holds: still here, and can be picked.
  expect(patienceLeft(pick(open(), 0, 150_500), 150_500)).toBe(0);
  const next = expire(open(), 151_000).shift;
  expect([fronts(next), next.index, next.served, meters(next, 151_000)]).toEqual([
    [2, 3],
    2,
    0,
    [null, 1, 1],
  ]);
  const paying = payUp(picked, 70_000);
  expect(fronts(expire(paying, 170_000).shift)).toEqual([null, 1]);
  // One who has waited since the start runs out during the order of a newer one.
  const late = pick(done(pick(open(), 0, 0), 60_000), 0, 100_000);
  const gone = expire(late, 153_000).shift;
  expect([gone.customer, fronts(gone), gone.served]).toEqual([late.customer, [null, 3], 1]);
});

test("0:00 sends the fronts home, and the order can be finished", () => {
  const first = done(pick(open(), 0, 0), 60_000);
  const second = pick(done(pick(first, 0, 62_000), 100_000), 0, 150_000);
  const late = expire(second, 180_000).shift;
  expect([fronts(late), frontPatience(late, 0, 180_000), isOver(late)]).toEqual([
    [null, null],
    null,
    false,
  ]);
  const over = serve(late, 180_000);
  expect([over.served, isOver(over), nextDeadline(over)]).toEqual([3, true, null]);
});

test("0:00 during the choice or the goodbye ends the shift", () => {
  const first = done(pick(open(), 0, 0), 60_000);
  const choosing = expire(first, 180_000).shift;
  expect([choosing.customer.phase, fronts(choosing), isOver(choosing)]).toEqual([
    "choosing",
    [null, null],
    true,
  ]);
  const goodbye = expire(serve(pick(first, 0, 150_000), 179_000), 180_000).shift;
  expect([fronts(goodbye), isOver(goodbye), nextDeadline(goodbye)]).toEqual([
    [null, null],
    true,
    null,
  ]);
});

test("no timer: target + 2 are picked", () => {
  let shift = open({ ...timed, timer: false });
  expect([nextDeadline(shift), meters(shift, 0)]).toEqual([null, [null, null, null]]);
  for (let n = 1; n < 5; n++) {
    shift = done(pick(shift, 1, 0), 0);
    expect(isOver(shift)).toBe(false);
  }
  const over = serve(pick(shift, 0, 0), 0);
  expect([over.queues?.picked, fronts(over), isOver(over)]).toEqual([5, [null, null], true]);
});

test("stopTimer() during an order, the goodbye and the choice", () => {
  const picked = stopTimer(pick(open(), 0, 0), 1000);
  expect([nextDeadline(picked), meters(picked, 1000)]).toEqual([null, [null, null, null]]);
  // Past the limit: the one at the station is the last, or one more after the choice.
  let shift = open();
  for (let n = 0; n < 6; n++) {
    shift = done(pick(shift, 0, n * 3000), n * 3000);
  }
  expect(isOver(serve(stopTimer(pick(shift, 0, 18_000), 18_000), 18_000))).toBe(true);
  expect(isOver(stopTimer(serve(pick(shift, 0, 18_000), 18_000), 18_000))).toBe(true);
  const choosing = stopTimer(shift, 18_000);
  expect([isOver(choosing), nextDeadline(choosing)]).toEqual([false, null]);
  expect(isOver(serve(pick(choosing, 1, 18_000), 18_000))).toBe(true);
});

test("guided: time stands still until the first picked customer leaves", () => {
  const shift = open({ ...timed, guided: true });
  expect([nextDeadline(shift), meters(shift, 1e6)]).toEqual([null, [null, 1, 1]]);
  const picked = pick(shift, 1, 500_000);
  expect([nextDeadline(picked), meters(picked, 900_000)]).toEqual([null, [1, 1, null]]);
  const next = done(picked, 900_000);
  expect([nextDeadline(next), meters(next, 902_000)]).toEqual([1_053_000, [null, 1, 1]]);
});

test("patient lengthens the patience of both", () => {
  const shift = open({ ...timed, patient: true });
  expect([nextDeadline(shift), present(shift.queues, "queues").fronts[1]?.meter]).toEqual([
    227_000,
    { kind: "half", endsAt: 227_000 },
  ]);
});
