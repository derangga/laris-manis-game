// What the belt says of an item, and when its discount is solved.
import type { Customer, Item } from "@laris/game/customer";
import { paidPieces } from "@laris/game/customer";
import type { Shift } from "@laris/game/shift";
import { m } from "../../paraglide/messages.js";
import { isGuiding } from "../../shift/guide";
import { isHelping } from "../../shift/help";
import { nameIn } from "./goods";

// The discount is the first sum. One who gave up never learns the answer from the belt.
export const isSolved = ({ phase, line }: Pick<Customer, "phase" | "line">): boolean =>
  phase === "asking" ? line > 0 : phase !== "gaveUp";

// Whether the belt shows what the discount does. The free pieces show it earlier: from their scan
// while Nenek explains them.
export const isMarked = (shift: Shift): boolean => {
  const { customer } = shift;
  const [first] = customer.items;
  const explained = isGuiding(shift) || isHelping(customer);
  return isSolved(customer) || (first?.deal === "free" && first.revealed && explained);
};

// Never the answer before `solved`.
export function dealLabel({ kind, price, count, deal, revealed }: Item, solved: boolean): string {
  const item = nameIn(kind);
  if (!revealed) {
    return m.basket_scan({ item: count === undefined ? item : `${count} ${item}` });
  }
  if (count !== undefined) {
    return solved
      ? m.deal_label_free({ count, item, price, free: count - paidPieces(count) })
      : m.bread_price({ count, item, price });
  }
  if (deal === "half") {
    return solved
      ? m.deal_label_half_solved({ item, price, now: price / 2 })
      : m.deal_label_half({ item, price });
  }
  return m.item_price({ item, price });
}
