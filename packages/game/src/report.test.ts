import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action, Rejected } from "./apply";
import "./basket";
import "./branch";
import "./bread";
import { changeDue, currentLine, customerAt, isAnswerShown, linesOf, totalOf } from "./customer";
import "./deals";
import { money } from "./money";
import { present } from "./present";
import { outcome } from "./progress";
import "./queues";
import { createRandom } from "./random";
import { isHelpingProfit, reportOf } from "./report";
import { expire, isOver, nextDeadline, NONE, pause, resume, start, stopTimer } from "./shift";
import type { Seat, Shift, ShiftOptions } from "./shift";
import { isStageId, STAGES } from "./stages";
import type { Stage, StageId } from "./stages";

const solo: ShiftOptions = { players: "solo", timer: true, patient: false, guided: false };

function send(shift: Shift, seat: Seat, action: Action, now = 0): Shift {
  const result = apply(shift, seat, action, now);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

const refused = (shift: Shift, action: Action, error: Rejected, seat: Seat = "money") =>
  expect(apply(shift, seat, action, 0)).toEqual({ ok: false, error });

const profit = (amount: number): Action => ({ kind: "enterProfit", amount: money(amount) });

const rightChange = (shift: Shift): Array<ReturnType<typeof money>> => {
  let left: number = changeDue(shift.customer);
  return [20, 10, 5, 2, 1].flatMap((piece) => {
    const times = Math.floor(left / piece);
    left -= times * piece;
    return Array.from({ length: times }, () => money(piece));
  });
};

// A World 6 shift with random wrong answers and customers who give up. `largest` is kept here by
// its own count of the wrong answers, to hold the shift against.
function play(seed: number) {
  const random = createRandom(seed, 0);
  const chance = (of: number) => random([1, of]) === 1;
  const stage = present((["6-1", "6-2", "6-3", "6-4"] as const)[random([0, 3])], "a stage");
  const options = { ...solo, timer: chance(2), patient: chance(2), guided: chance(2) };
  let shift = start(stage, options, seed, 0);
  let now = 0;
  let wrong = 0;
  let shown = false;
  let largest: number | undefined;
  // Some children miss often, so that some shifts fail.
  const often = random([2, 6]);
  const answer = (seat: Seat, right: Action, miss: Action) => {
    const missed = chance(often);
    wrong = missed ? wrong + 1 : 0;
    shown ||= wrong >= 3;
    shift = send(shift, seat, missed ? miss : right, now);
  };
  while (!isOver(shift)) {
    const { customer, wait } = shift;
    now += 500;
    if (customer.phase === "leaving" || customer.phase === "gaveUp") {
      now = Math.max(now, present(nextDeadline(shift), "a deadline"));
      shift = expire(shift, now).shift;
      wrong = 0;
      shown = false;
    } else if (wait.kind === "patience" && (wait.endsAt <= now || chance(30))) {
      now = wait.endsAt;
      shift = expire(shift, now).shift;
    } else if (customer.phase === "paying") {
      shift = send(shift, "money", { kind: "takeMoney" }, now);
    } else if (customer.phase === "change") {
      const pieces = rightChange(shift);
      answer(
        "money",
        { kind: "giveChange", pieces },
        { kind: "giveChange", pieces: [...pieces.slice(1), money(pieces[0] === 1 ? 2 : 1)] },
      );
      if (shift.customer.phase === "leaving" && !shown) {
        largest = Math.max(largest ?? 0, present(linesOf(customer.items).at(-1), "a line").answer);
      }
    } else {
      const item = customer.items.findIndex(({ revealed }) => !revealed);
      if (item >= 0) {
        shift = send(shift, "items", { kind: "reveal", item }, now);
        continue;
      }
      const { answer: sum } = currentLine(customer);
      answer(
        "money",
        { kind: "enterTotal", amount: sum },
        { kind: "enterTotal", amount: money(sum + 1) },
      );
    }
  }
  return { shift, largest, now, random };
}

test("the report never changes what the shift earned", () => {
  const seen = new Set<string>();
  for (let seed = 0; seed < 2000; seed++) {
    const { shift, largest, now, random } = play(seed);
    const earned = outcome(shift);
    const report = reportOf(shift);
    expect(report !== undefined).toBe(earned.stars > 0);
    seen.add(`${shift.stage} ${earned.stars > 0 ? "passed" : "failed"}`);
    if (!report) {
      refused(shift, profit(20), "wrongMoment");
      continue;
    }
    const sold = present(largest, "a counted order");
    const cost = Math.round((sold * 2) / 30) * 10;
    expect(report).toEqual({
      sold: money(sold),
      cost: money(cost),
      profit: money(sold - cost),
      misses: 0,
      solved: false,
    });
    const misses = random([0, 8]);
    let next = shift;
    for (let n = 0; n <= misses; n++) {
      // No clock has a say: a late tap, a pause and a stopped timer change nothing.
      const later = now + random([0, 1_000_000]);
      const waited = random([0, 1]) === 0 ? pause(next, later) : expire(next, later).shift;
      expect(reportOf(waited)).toEqual(present(reportOf(next), "a report"));
      const amount = sold - cost + (n < misses ? 1 : 0);
      next = send(waited, "money", profit(amount), later);
      next = stopTimer(resume(next, later), later);
      const answered = present(reportOf(next), "a report");
      const missed = Math.min(n + 1, misses);
      expect([answered.misses, answered.solved]).toEqual([missed, n === misses]);
      expect([isHelpingProfit(answered), isAnswerShown(answered)]).toEqual([
        n < misses && missed >= 2,
        missed >= 3,
      ]);
      expect(outcome(next)).toEqual(earned);
      expect([next.customer, next.served, next.wrongFirstTries, next.largestTotal]).toEqual([
        shift.customer,
        shift.served,
        shift.wrongFirstTries,
        shift.largestTotal,
      ]);
    }
    refused(next, profit(sold - cost), "wrongMoment");
  }
  const stages = ["6-1", "6-2", "6-3", "6-4"];
  expect([...seen].toSorted()).toEqual(
    stages.flatMap((stage) => [`${stage} failed`, `${stage} passed`]),
  );
});

// A shift that ended with these counted.
function ended(stage: StageId, served: number, largest?: number): Shift {
  const begun = start(stage, solo, 1, 0);
  return {
    ...begun,
    customer: { ...begun.customer, phase: "leaving" },
    served,
    wait: NONE,
    ...(largest !== undefined && { largestTotal: money(largest) }),
  };
}

test("the profit is 14 to 165", () => {
  const totals = new Set<number>();
  for (const stage of ["6-1", "6-2", "6-3", "6-4"] as const) {
    for (let seed = 0; seed < 10_000; seed++) {
      totals.add(totalOf(customerAt(stage, seed, 0).items));
    }
  }
  const profits = [...totals].map(
    (total) => present(reportOf(ended("6-1", 3, total)), "a report").profit,
  );
  expect([Math.min(...profits), Math.max(...profits)]).toEqual([14, 165]);
});

test("an order whose answer was shown is not the largest", () => {
  let shift = start("6-1", solo, 1, 0);
  let now = 0;
  for (const [price, misses] of [
    [40, 0],
    [48, 3],
    [44, 0],
  ] as const) {
    if (shift.customer.phase === "leaving") {
      now = present(nextDeadline(shift), "a deadline");
      shift = expire(shift, now).shift;
    }
    const items = [
      { kind: "jaket", price: money(80), percent: 50, revealed: true },
      { kind: "tas", price: money(price), revealed: true },
    ] as const;
    shift = { ...shift, customer: { ...shift.customer, items, payment: money(100) } };
    while (shift.customer.phase === "asking") {
      const { answer } = currentLine(shift.customer);
      const miss = shift.customer.line === 0 && shift.customer.misses < misses;
      const amount = money(answer + (miss ? 1 : 0));
      shift = send(shift, "money", { kind: "enterTotal", amount }, now);
    }
    shift = send(shift, "money", { kind: "takeMoney" }, now);
    shift = send(shift, "money", { kind: "giveChange", pieces: rightChange(shift) }, now);
  }
  shift = expire(shift, 10_000_000).shift;
  expect([shift.served, isOver(shift)]).toEqual([2, true]);
  expect(reportOf(shift)?.sold).toBe(money(84));
});

test("a failed shift has no report", () => {
  const shift = ended("6-1", 1, 104);
  expect(reportOf(shift)).toBeUndefined();
  refused(shift, profit(34), "wrongMoment");
});

test("Worlds 1 to 5 never have a report", () => {
  for (const stage of Object.keys(STAGES).filter(isStageId)) {
    const { branch, target }: Stage = STAGES[stage];
    if (branch) {
      continue;
    }
    const begun = start(stage, solo, 1, 0);
    const paying: Shift = {
      ...begun,
      customer: { ...begun.customer, phase: "paying", payment: null },
    };
    const sold = send(paying, "money", { kind: "takeMoney" });
    expect([sold.served, sold.largestTotal]).toEqual([1, undefined]);
    const over = ended(stage, target);
    expect([isOver(over), outcome(over).stars, reportOf(over)]).toEqual([true, 3, undefined]);
    refused(over, profit(20), "wrongMoment");
  }
});

test("after the end, only the profit is still answered, and by the money seat", () => {
  const over = ended("6-1", 3, 104);
  const actions: ReadonlyArray<readonly [Seat, Action]> = [
    ["items", { kind: "pickQueue", queue: 0 }],
    ["items", { kind: "reveal", item: 0 }],
    ["items", { kind: "fillBox", tray: 0 }],
    ["items", { kind: "takeBack" }],
    ["items", { kind: "openShelf" }],
    ["items", { kind: "closeShelf" }],
    ["items", { kind: "lookUp", item: 0 }],
    ["money", { kind: "enterTotal", amount: money(104) }],
    ["money", { kind: "takeMoney" }],
    ["money", { kind: "giveChange", pieces: [money(1)] }],
  ];
  for (const [seat, action] of actions) {
    refused(over, action, "wrongMoment", seat);
  }
  refused(over, profit(34), "wrongSeat", "items");
  // 104 sold, and two thirds of it, rounded to ten, is 70.
  expect(reportOf(send(over, "money", profit(34)))?.solved).toBe(true);
  // Before the end there is no report to answer.
  refused(
    { ...start("6-1", solo, 1, 0), largestTotal: money(104), served: 3 },
    profit(34),
    "wrongMoment",
  );
});
