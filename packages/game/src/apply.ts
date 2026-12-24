import { isAnswerShown, totalOf } from "./customer";
import type { Customer } from "./customer";
import type { Money } from "./money";
import { expire, isOver, leave, stopPatience } from "./shift";
import type { Seat, Shift, Step } from "./shift";

export type Action =
  // `item` is the position in customer.items.
  | { readonly kind: "reveal"; readonly item: number }
  | { readonly kind: "enterTotal"; readonly amount: Money }
  | { readonly kind: "takeMoney" };

export type Rejected = "wrongSeat" | "wrongMoment" | "noSuchItem" | "priceHidden";

export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

const SEATS = {
  reveal: "items",
  enterTotal: "money",
  takeMoney: "money",
} as const satisfies Record<Action["kind"], Seat>;

const accept = (shift: Shift): Result<Step, Rejected> => ({ ok: true, value: { shift } });

const reject = (error: Rejected): Result<Step, Rejected> => ({ ok: false, error });

export function apply(
  before: Shift,
  seat: Seat,
  action: Action,
  now: number,
): Result<Step, Rejected> {
  if (before.pausedAt !== null) {
    return reject("wrongMoment");
  }
  // A late timer must not let a customer be served after they left.
  const { shift } = expire(before, now);
  if (isOver(shift)) {
    return reject("wrongMoment");
  }
  if (seat !== SEATS[action.kind]) {
    return reject("wrongSeat");
  }
  const { customer } = shift;
  const update = (changes: Partial<Customer>): Shift => ({
    ...shift,
    customer: { ...customer, ...changes },
  });

  switch (action.kind) {
    case "reveal": {
      if (customer.phase !== "asking") {
        return reject("wrongMoment");
      }
      if (!customer.items[action.item]) {
        return reject("noSuchItem");
      }
      // Tapping a shown price again is harmless, so it is not rejected.
      const items = customer.items.map((item, position) =>
        position === action.item ? { ...item, revealed: true } : item,
      );
      return accept(update({ items }));
    }
    case "enterTotal": {
      if (customer.phase !== "asking") {
        return reject("wrongMoment");
      }
      if (customer.items.some((item) => !item.revealed)) {
        return reject("priceHidden");
      }
      if (action.amount === totalOf(customer.items)) {
        return accept({ ...update({ phase: "paying" }), wait: stopPatience(shift, now) });
      }
      return accept({
        ...update({ misses: customer.misses + 1 }),
        wrongFirstTries: shift.wrongFirstTries + (customer.misses === 0 ? 1 : 0),
      });
    }
    case "takeMoney": {
      if (customer.phase !== "paying") {
        return reject("wrongMoment");
      }
      return accept({
        ...leave(shift, "leaving", now),
        served: shift.served + (isAnswerShown(customer) ? 0 : 1),
      });
    }
  }
}
