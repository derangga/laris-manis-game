import {
  changeDue,
  currentLine,
  isCounted,
  isReady,
  linesOf,
  theBasket,
  theBread,
} from "./customer";
import type { BoxAction, Customer, ShelfAction } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { expire, isOver, leave, stopPatience, theQueues } from "./shift";
import type { Seat, Shift, Step } from "./shift";

export type Action =
  | BoxAction
  | ShelfAction
  // Who is next, with two queues: 0 the left one, 1 the right one.
  | { readonly kind: "pickQueue"; readonly queue: 0 | 1 }
  // `item` is the position in customer.items.
  | { readonly kind: "reveal"; readonly item: number }
  | { readonly kind: "enterTotal"; readonly amount: Money }
  | { readonly kind: "takeMoney" }
  // The coins and notes on the tray, sent once.
  | { readonly kind: "giveChange"; readonly pieces: ReadonlyArray<Money> };

// The coins and notes of the drawer. It never runs out.
export const DRAWER: ReadonlyArray<Money> = [1, 2, 5, 10, 20].map(money);
export const MOST_PIECES = 10;

export type Rejected = "wrongSeat" | "wrongMoment" | "noSuchItem" | "priceHidden" | "badChange";

export type Result<T, E> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: E };

const SEATS = {
  pickQueue: "items",
  reveal: "items",
  enterTotal: "money",
  takeMoney: "money",
  giveChange: "money",
  fillBox: "items",
  takeBack: "items",
  openShelf: "items",
  closeShelf: "items",
  lookUp: "items",
} as const satisfies Record<Action["kind"], Seat>;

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
  // Taps do nothing during "Serbu!".
  if (isOver(shift) || shift.startingUntil !== undefined) {
    return reject("wrongMoment");
  }
  if (seat !== SEATS[action.kind]) {
    return reject("wrongSeat");
  }
  const { customer } = shift;
  // Every accepted action goes through here, as it may change the speed of the other queue.
  const accept = (next: Shift): Result<Step, Rejected> => ({
    ok: true,
    value: { shift: next.queues ? theQueues().retime(next, now) : next },
  });
  const update = (changes: Partial<Customer>): Shift => ({
    ...shift,
    customer: { ...customer, ...changes },
  });
  // The one place where a sale ends and counts, with or without change.
  const finish = (): Shift => ({
    ...leave(shift, "leaving", now),
    served: shift.served + (isCounted(customer) ? 1 : 0),
  });
  const miss = (changes: Partial<Customer>, first: boolean): Shift => ({
    ...update(changes),
    wrongFirstTries: shift.wrongFirstTries + (first ? 1 : 0),
  });

  switch (action.kind) {
    case "pickQueue": {
      if (customer.phase !== "choosing") {
        return reject("wrongMoment");
      }
      return accept(theQueues().pick(shift, action.queue, now));
    }
    case "fillBox":
    case "takeBack": {
      if (customer.phase !== "packing") {
        return reject("wrongMoment");
      }
      const changes = theBread().pack(customer, action);
      return changes ? accept(update(changes)) : reject("noSuchItem");
    }
    case "openShelf":
    case "closeShelf":
    case "lookUp": {
      if (customer.phase !== "asking" || !customer.missing) {
        return reject("wrongMoment");
      }
      const changes = theBasket().look(customer, action);
      if (changes) {
        return accept(update(changes));
      }
      // With the shelf open, only a tap beside it can fail to look something up.
      return reject(
        action.kind === "lookUp" && customer.missing.open ? "noSuchItem" : "wrongMoment",
      );
    }
    case "reveal": {
      const { missing } = customer;
      // The open shelf covers the belt, and would hold the other meter still for free.
      if (customer.phase !== "asking" || missing?.open) {
        return reject("wrongMoment");
      }
      const scanned = customer.items[action.item];
      if (!scanned) {
        return reject("noSuchItem");
      }
      if (missing?.item === action.item && !scanned.revealed) {
        return accept(update({ missing: { ...missing, noPrice: true } }));
      }
      // Tapping a shown price again is harmless, so it is not rejected.
      const items = customer.items.map((item, position) =>
        position === action.item ? { ...item, revealed: true } : item,
      );
      return accept(update({ items }));
    }
    case "enterTotal": {
      if (customer.phase !== "asking" || customer.missing?.open) {
        return reject("wrongMoment");
      }
      if (!isReady(customer)) {
        return reject("priceHidden");
      }
      const { line, misses, worstMisses } = customer;
      const lines = linesOf(customer.items);
      // The price of the pieces to pay for answers their number too. It is always the higher one.
      const priced =
        currentLine(customer).op === "free" && action.amount === lines[line + 1]?.answer;
      if (!priced && action.amount !== currentLine(customer).answer) {
        // All sums of one order are one answer, so only its first miss counts.
        return accept(miss({ misses: misses + 1 }, misses === 0 && worstMisses === 0));
      }
      const next = line + (priced ? 2 : 1);
      if (next < lines.length) {
        const worst = Math.max(worstMisses, misses);
        return accept(update({ line: next, misses: 0, worstMisses: worst }));
      }
      return accept({ ...update({ phase: "paying" }), wait: stopPatience(shift, now) });
    }
    case "takeMoney": {
      if (customer.phase !== "paying") {
        return reject("wrongMoment");
      }
      // Patience is stopped since the last right sum, so change needs nothing from the clock.
      return accept(customer.payment === null ? finish() : update({ phase: "change" }));
    }
    case "giveChange": {
      if (customer.phase !== "change") {
        return reject("wrongMoment");
      }
      const { pieces } = action;
      if (
        pieces.length === 0 ||
        pieces.length > MOST_PIECES ||
        !pieces.every((piece) => DRAWER.includes(piece))
      ) {
        return reject("badChange");
      }
      if (pieces.reduce<number>((sum, piece) => sum + piece, 0) === changeDue(customer)) {
        return accept(finish());
      }
      return accept(miss({ changeMisses: customer.changeMisses + 1 }, customer.changeMisses === 0));
    }
  }
}
