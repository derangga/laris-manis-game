// The orders of World 3. Loaded only with the bakery, so nothing here is in the first download.
import { addBread, totalOf } from "./customer";
import type { Item, Order, Random } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import type { Stage } from "./stages";

// The bakery's totals stay below its largest note.
const MOST_BREAD = 49;
const BREAD_NOTES: ReadonlyArray<Money> = [10, 20, 50].map(money);

function pickBread({ prices, pieces }: Extract<Stage, { pieces: object }>, random: Random): Order {
  const items: Array<Item> = [];
  for (const [min, max] of pieces) {
    const left = MOST_BREAD - totalOf(items);
    // Another kind, and one whose fewest pieces still fit.
    const offers = prices.filter(
      ([kind, [price]]) => price * min <= left && items.every((item) => item.kind !== kind),
    );
    const [kind, [price]] = present(offers[random([0, offers.length - 1])], "a bread");
    const count = random([min, Math.min(max, Math.floor(left / price))]);
    items.push({ kind, price, count, revealed: false });
  }
  const total = totalOf(items);
  return {
    items,
    payment: present(
      BREAD_NOTES.find((note) => note > total),
      "a note",
    ),
  };
}

// Registers itself, so that importing this file is all a world or a test has to do.
addBread(pickBread);
