import { isAnswerShown, totalOf, type Customer } from "./customer";
import type { Money } from "./money";
import type { Seat, Shift } from "./shift";

export type Action =
  // `item` is the position in customer.items.
  | { readonly kind: "reveal"; readonly item: number }
  | { readonly kind: "enterTotal"; readonly amount: Money }
  | { readonly kind: "takeMoney" };

export type Rejected = "wrongSeat" | "wrongMoment" | "noSuchItem" | "priceHidden";

// What apply() returns. Every effect so far shows when the old and new shift are compared,
// so the shift is all there is.
export type Step = { readonly shift: Shift };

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
  shift: Shift,
  seat: Seat,
  action: Action,
  _now: number,
): Result<Step, Rejected> {
  if (seat !== SEATS[action.kind]) return reject("wrongSeat");
  const { customer } = shift;
  const update = (changes: Partial<Customer>): Shift => ({
    ...shift,
    customer: { ...customer, ...changes },
  });

  switch (action.kind) {
    case "reveal": {
      if (customer.phase !== "asking") return reject("wrongMoment");
      if (!customer.items[action.item]) return reject("noSuchItem");
      // Tapping a shown price again is harmless, so it is not rejected.
      const items = customer.items.map((item, position) =>
        position === action.item ? { ...item, revealed: true } : item,
      );
      return accept(update({ items }));
    }
    case "enterTotal": {
      if (customer.phase !== "asking") return reject("wrongMoment");
      if (customer.items.some((item) => !item.revealed)) return reject("priceHidden");
      if (action.amount === totalOf(customer.items)) return accept(update({ phase: "paying" }));
      return accept({
        ...update({ misses: customer.misses + 1 }),
        wrongFirstTries: shift.wrongFirstTries + (customer.misses === 0 ? 1 : 0),
      });
    }
    case "takeMoney": {
      if (customer.phase !== "paying") return reject("wrongMoment");
      return accept({
        ...update({ phase: "leaving" }),
        served: shift.served + (isAnswerShown(customer) ? 0 : 1),
      });
    }
  }
}
