import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import { createRandom } from "./random";
import { STAGES } from "./stages";
import type { ItemKind, Stage, StageId } from "./stages";

export type Regular = "ibu" | "kid" | "bapak";

// The price is hidden from the players until the item is revealed.
export type Item = { readonly kind: ItemKind; readonly price: Money; readonly revealed: boolean };

// World 1 pays the exact total, so there is no payment to store.
export type Customer = {
  readonly regular: Regular;
  readonly items: ReadonlyArray<Item>;
  // asking: patience runs. paying: the total was right. leaving: the money was taken.
  // gaveUp: patience ran out, and they leave unserved.
  readonly phase: "asking" | "paying" | "leaving" | "gaveUp";
  // Wrong totals. It keeps counting after the answer is shown.
  readonly misses: number;
};

const TURNS = ["ibu", "kid", "bapak"] as const satisfies ReadonlyArray<Regular>;

const KINDS = ["egg", "noodles", "soap", "soySauce"] as const satisfies ReadonlyArray<ItemKind>;

export const totalOf = (items: ReadonlyArray<Item>): Money =>
  money(items.reduce((sum, item) => sum + item.price, 0));

// From the third miss on, and the customer no longer counts as served.
export const isAnswerShown = (customer: Customer): boolean => customer.misses >= 3;

// The customer number `index` of a shift, counted from 0. A shift has no fixed number of them.
export function customerAt(stage: StageId, seed: number, index: number): Customer {
  const random = createRandom(seed, index);
  const items = pickOrder(STAGES[stage], random);
  return { regular: present(TURNS[index % 3], "regular"), items, phase: "asking", misses: 0 };
}

function pickOrder(stage: Stage, random: ReturnType<typeof createRandom>): Array<Item> {
  const [minTotal, maxTotal] = stage.total;
  for (;;) {
    // One price for each kind, so two of a kind cost the same.
    const offers = KINDS.map((kind) => ({
      kind,
      price: money(random(stage.prices[kind])),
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
