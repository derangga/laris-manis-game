import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action, Rejected } from "./apply";
import { isAnswerShown, totalOf } from "./customer";
import { money } from "./money";
import { outcome } from "./progress";
import { start } from "./shift";
import type { Seat, Shift } from "./shift";

const fresh = () =>
  start("1-4", { players: "solo", timer: true, patient: false, guided: false }, 42, 0);

const isObject = (value: unknown): value is object => typeof value === "object" && value !== null;

function freeze<T>(value: T): T {
  if (isObject(value)) {
    Object.values(value).forEach(freeze);
  }
  return Object.freeze(value);
}

// Every input is frozen, so a mutation inside apply() throws.
function send(shift: Shift, seat: Seat, action: Action): Shift {
  const result = apply(freeze(shift), seat, action, 0);
  if (!result.ok) {
    throw new Error(`rejected: ${result.error}`);
  }
  return result.value.shift;
}

function refused(shift: Shift, seat: Seat, action: Action, error: Rejected) {
  const before = structuredClone(shift);
  expect(apply(freeze(shift), seat, action, 0)).toEqual({ ok: false, error });
  expect(shift).toEqual(before);
}

const revealAll = (shift: Shift): Shift =>
  shift.customer.items.reduce(
    (next, _, item) => send(next, "items", { kind: "reveal", item }),
    shift,
  );

const right = (shift: Shift): Action => ({
  kind: "enterTotal",
  amount: totalOf(shift.customer.items),
});

const wrong = (shift: Shift): Action => ({
  kind: "enterTotal",
  amount: money(totalOf(shift.customer.items) + 1),
});

for (const misses of [0, 1, 2, 3, 5]) {
  test(`from asking to leaving after ${misses} misses`, () => {
    const shown = misses >= 3;
    let shift = revealAll(fresh());
    for (let n = 1; n <= misses; n++) {
      shift = send(shift, "money", wrong(shift));
      expect(shift.customer).toMatchObject({ phase: "asking", misses: n });
      expect(isAnswerShown(shift.customer)).toBe(n >= 3);
    }
    shift = send(shift, "money", right(shift));
    expect(shift.customer.phase).toBe("paying");
    expect(shift.served).toBe(0);
    shift = send(shift, "money", { kind: "takeMoney" });
    expect(shift.customer.phase).toBe("leaving");
    expect(shift.served).toBe(shown ? 0 : 1);
    expect(shift.wrongFirstTries).toBe(misses === 0 ? 0 : 1);
  });
}

// A market customer who pays 20 for goods that cost 12, so the change is 8.
const market = (): Shift => {
  const shift = start("2-2", { players: "solo", timer: true, patient: false, guided: false }, 1, 0);
  const items = shift.customer.items.map((item) => ({ ...item, price: money(6) }));
  return { ...shift, customer: { ...shift.customer, items, payment: money(20) } };
};

const give = (...pieces: ReadonlyArray<number>): Action => ({
  kind: "giveChange",
  pieces: pieces.map(money),
});

const takeAfter = (shift: Shift, misses: number): Shift => {
  let next = revealAll(shift);
  for (let n = 0; n < misses; n++) {
    next = send(next, "money", wrong(next));
  }
  next = send(next, "money", right(next));
  return send(next, "money", { kind: "takeMoney" });
};

test("any mix with the right sum is right change", () => {
  const waiting = takeAfter(market(), 0);
  expect([waiting.customer.phase, waiting.served]).toEqual(["change", 0]);
  for (const pieces of [
    [5, 2, 1],
    [2, 2, 2, 2],
    [1, 1, 1, 1, 1, 1, 1, 1],
    [1, 5, 2],
    [2, 2, 1, 1, 1, 1],
  ]) {
    const done = send(waiting, "money", give(...pieces));
    expect([done.customer.phase, done.served, done.wrongFirstTries]).toEqual(["leaving", 1, 0]);
    refused(done, "money", give(...pieces), "wrongMoment");
    refused(done, "money", { kind: "takeMoney" }, "wrongMoment");
  }
});

for (const misses of [1, 2, 3, 4]) {
  test(`right change after ${misses} wrong tries`, () => {
    let shift = takeAfter(market(), 0);
    for (let n = 1; n <= misses; n++) {
      shift = send(shift, "money", give(n === 1 ? 10 : 5));
      expect(shift.customer).toMatchObject({ phase: "change", changeMisses: n, misses: 0 });
    }
    shift = send(shift, "money", give(5, 2, 1));
    expect([shift.served, shift.wrongFirstTries]).toEqual([misses >= 3 ? 0 : 1, 1]);
  });
}

test("a shown total or a shown change keeps the customer from counting", () => {
  // Three wrong totals, and the change still has its three fresh tries.
  let shift = takeAfter(market(), 3);
  expect(shift.customer.changeMisses).toBe(0);
  expect(send(shift, "money", give(5, 2, 1)).served).toBe(0);

  shift = takeAfter(market(), 0);
  for (let n = 0; n < 3; n++) {
    shift = send(shift, "money", give(1));
  }
  expect(send(shift, "money", give(5, 2, 1)).served).toBe(0);
});

test("impossible change is rejected and counts no miss", () => {
  const waiting = takeAfter(market(), 0);
  refused(waiting, "money", give(), "badChange");
  refused(waiting, "money", give(1, 1, 1, 1, 1, 1, 1, 1, 0, 0, 0), "badChange");
  refused(waiting, "money", give(...Array.from({ length: 11 }, () => 1)), "badChange");
  refused(waiting, "money", give(4, 4), "badChange");
  refused(waiting, "money", give(8), "badChange");
  refused(waiting, "items", give(5, 2, 1), "wrongSeat");
  refused(waiting, "money", { kind: "takeMoney" }, "wrongMoment");
  refused(revealAll(market()), "money", give(5, 2, 1), "wrongMoment");
});

test("one wrong total and one wrong change give 2 stars at the target, not 3", () => {
  // The fourth and last customer of a shift with a target of 4.
  const served = { ...market(), stage: "2-1" as const, served: 3 };
  const finish = (misses: number, changeMisses: number) => {
    let shift = takeAfter(served, misses);
    for (let n = 0; n < changeMisses; n++) {
      shift = send(shift, "money", give(1));
    }
    return outcome(send(shift, "money", give(5, 2, 1)));
  };
  expect(finish(0, 0)).toMatchObject({ stars: 3, gold: true });
  expect(finish(1, 0)).toMatchObject({ stars: 3, gold: false });
  expect(finish(0, 1)).toMatchObject({ stars: 3, gold: false });
  expect(finish(1, 1)).toMatchObject({ stars: 2, gold: false, wrongFirstTries: 2 });
});

test("each of two items of the same kind needs its own reveal", () => {
  let shift = fresh();
  const { items } = shift.customer;
  const twin = items.findIndex((item, i) => items.findIndex((x) => x.kind === item.kind) !== i);
  expect(twin).toBeGreaterThan(-1);
  shift = send(shift, "items", { kind: "reveal", item: twin });
  expect(shift.customer.items.map((item) => item.revealed)).toEqual(
    items.map((_, i) => i === twin),
  );
  // Again: nothing changes.
  expect(send(shift, "items", { kind: "reveal", item: twin })).toEqual(shift);
});

test("a total with a hidden price is rejected and counts no miss", () => {
  const shift = send(fresh(), "items", { kind: "reveal", item: 0 });
  refused(shift, "money", wrong(shift), "priceHidden");
  refused(shift, "money", right(shift), "priceHidden");
});

test("a wrong seat, a wrong moment and a missing item are rejected", () => {
  const asking = revealAll(fresh());
  const paying = send(asking, "money", right(asking));
  const leaving = send(paying, "money", { kind: "takeMoney" });
  const reveal: Action = { kind: "reveal", item: 0 };
  const take: Action = { kind: "takeMoney" };

  refused(asking, "money", reveal, "wrongSeat");
  refused(asking, "items", right(asking), "wrongSeat");
  refused(paying, "items", take, "wrongSeat");
  for (const item of [-1, 0.5, 5]) {
    refused(asking, "items", { kind: "reveal", item }, "noSuchItem");
  }
  refused(asking, "money", take, "wrongMoment");
  for (const shift of [paying, leaving]) {
    refused(shift, "items", reveal, "wrongMoment");
    refused(shift, "money", right(shift), "wrongMoment");
  }
  refused(leaving, "money", take, "wrongMoment");
});
