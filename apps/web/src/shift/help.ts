// Nenek's three steps of help after wrong totals (game proposal: When an answer is wrong). Those for
// change come with the set of the world.
import { isAnswerShown, totalOf } from "@laris/game/customer";
import type { Customer } from "@laris/game/customer";
import type { Money } from "@laris/game/money";
import { m } from "../paraglide/messages.js";

// What a world's own help draws over its text: rows to count, or jumps along a number line.
export type Drawing =
  | { readonly count: number; readonly price: number }
  | { readonly jumps: ReadonlyArray<number>; readonly give?: ReadonlyArray<Money> };

export type Help =
  | { readonly kind: "none" }
  | { readonly kind: "puzzled" }
  | { readonly kind: "hint"; readonly text: string }
  // One row for each item, in the order on the counter.
  | { readonly kind: "blocks"; readonly prices: ReadonlyArray<number>; readonly answer: number }
  // Count up from the total to the money, in a world with change.
  | { readonly kind: "count"; readonly total: number; readonly paid: number }
  // Drawn by the Blocks of the world's set. The text may have more than one line.
  | { readonly kind: "own"; readonly text: string; readonly drawing?: Drawing };

// Nenek is there from the second miss of a sum until it is right or the customer gives up, and from
// the third tray that did not fit until the boxes are full.
export const isHelping = ({ phase, misses, changeMisses, packing }: Customer): boolean =>
  (phase === "asking" && misses >= 2) ||
  (phase === "change" && changeMisses >= 2) ||
  (phase === "packing" && (packing?.misses ?? 0) >= 3);

// The next step, counted from the largest price. The texts are the mockup's.
function hintFor(prices: ReadonlyArray<number>): string {
  // An order has at least two items.
  const [first = 0, second = 0, third = 0] = prices.toSorted((a, b) => b - a);
  if (prices.length < 3) {
    return m.nenek_hint_two({ first, second });
  }
  const sum = first + second;
  return prices.length > 3
    ? m.nenek_hint_many({ first, second, sum })
    : m.nenek_hint_three({ first, second, sum, third });
}

export function helpFor(customer: Customer): Help {
  if (customer.phase !== "asking" || customer.misses === 0) {
    return { kind: "none" };
  }
  if (!isHelping(customer)) {
    return { kind: "puzzled" };
  }
  const prices = customer.items.map((item) => item.price);
  return isAnswerShown(customer)
    ? { kind: "blocks", prices, answer: totalOf(customer.items) }
    : { kind: "hint", text: hintFor(prices) };
}

// Under the blocks. A small phone has room for the total only with up to three rows.
export function answerLine(total: number, rows: number, wide: boolean): string {
  const ask = m.nenek_type({ total });
  if (wide) {
    return `${m.nenek_total({ total })} ${ask}`;
  }
  return rows > 3 ? ask : `${m.nenek_so({ total })}\n${ask}`;
}
