import { expect, test } from "bun:test";
import { apply } from "./apply";
import type { Action, Rejected } from "./apply";
import { isAnswerShown, totalOf } from "./customer";
import { money } from "./money";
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
