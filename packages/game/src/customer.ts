import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import { createRandom } from "./random";
import { STAGES } from "./stages";
import type { ItemKind, Note, Range, Stage, StageId } from "./stages";

export type Regular = "ibu" | "kid" | "bapak";
// Who can stand at a counter: the regulars, and the customers of later worlds.
export type Look = Regular | "ojek" | "koki" | "tante" | "kakek" | "adik";

// The price is hidden from the players until the item is revealed.
export type Item = { readonly kind: ItemKind; readonly price: Money; readonly revealed: boolean };

export type Customer = {
  readonly regular: Look;
  readonly items: ReadonlyArray<Item>;
  // asking: patience runs. paying: the total was right. leaving: the money was taken.
  // gaveUp: patience ran out, and they leave unserved.
  readonly phase: "asking" | "paying" | "leaving" | "gaveUp";
  // Wrong totals. It keeps counting after the answer is shown.
  readonly misses: number;
  // The note they pay with. null: they pay the exact total.
  readonly payment: Money | null;
};

const WARUNG: ReadonlyArray<Look> = ["ibu", "kid", "bapak"];
// The new ones come between the regulars, so that a short shift already has some of both.
const MARKET: ReadonlyArray<Look> = [
  "ojek",
  "ibu",
  "koki",
  "kid",
  "tante",
  "bapak",
  "kakek",
  "adik",
];

export const totalOf = (items: ReadonlyArray<Item>): Money =>
  money(items.reduce((sum, item) => sum + item.price, 0));

// From the third miss on, and the customer no longer counts as served.
export const isAnswerShown = (customer: Customer): boolean => customer.misses >= 3;

type Random = ReturnType<typeof createRandom>;

// The customer number `index` of a shift, counted from 0. A shift has no fixed number of them.
export function customerAt(stage: StageId, seed: number, index: number): Customer {
  const random = createRandom(seed, index);
  const rules: Stage = STAGES[stage];
  const people = rules.notes ? MARKET : WARUNG;
  // Drawn only where there are notes, so the orders of World 1 stay what they were.
  const paid = rules.notes && pickPayment(rules.notes, random);
  const items = pickOrder(rules, paid?.total ?? present(rules.total, "a total"), random);
  return {
    regular: present(people[index % people.length], "regular"),
    items,
    phase: "asking",
    misses: 0,
    payment: paid?.note ?? null,
  };
}

const pickPayment = (notes: ReadonlyArray<Note>, random: Random): Note =>
  present(notes[random([0, notes.length - 1])], "a note");

function pickOrder(stage: Stage, [minTotal, maxTotal]: Range<Money>, random: Random): Array<Item> {
  for (;;) {
    // One price for each kind, so two of a kind cost the same.
    const offers = stage.prices.map(([kind, price]) => ({
      kind,
      price: money(random(price)),
      revealed: false,
    }));
    const items: Array<Item> = [];
    const count = random(stage.items);
    while (items.length < count) {
      const left = offers.filter(
        ({ kind }) => items.filter((item) => item.kind === kind).length < stage.maxPerKind,
      );
      items.push(present(left[random([0, left.length - 1])], "offer"));
    }
    const total = totalOf(items);
    if (total >= minTotal && total <= maxTotal) {
      return items;
    }
  }
}
