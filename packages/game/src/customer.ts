import { money, type Money } from "./money";
import { createRandom } from "./random";
import { STAGES, type ItemKind, type Stage, type StageId } from "./stages";

export type Regular = "ibu" | "kid" | "bapak";

export type Item = { readonly kind: ItemKind; readonly price: Money };

// World 1 pays the exact total, so there is no payment to store.
export type Customer = { readonly regular: Regular; readonly items: readonly Item[] };

const TURNS = ["ibu", "kid", "bapak"] as const satisfies readonly Regular[];

const KINDS = ["egg", "noodles", "soap", "soySauce"] as const satisfies readonly ItemKind[];

export const totalOf = (items: readonly Item[]): Money =>
  money(items.reduce((sum, item) => sum + item.price, 0));

// The customer number `index` of a shift, counted from 0. A shift has no fixed number of them.
export function customerAt(stage: StageId, seed: number, index: number): Customer {
  const random = createRandom(seed, index);
  return { regular: TURNS[index % 3]!, items: pickOrder(STAGES[stage], random) };
}

function pickOrder(stage: Stage, random: ReturnType<typeof createRandom>): Item[] {
  const [minTotal, maxTotal] = stage.total;
  for (;;) {
    // One price for each kind, so two of a kind cost the same.
    const offers = KINDS.map((kind) => ({ kind, price: money(random(stage.prices[kind])) }));
    const items: Item[] = [];
    const count = random(stage.items);
    while (items.length < count) {
      const left = offers.filter(
        ({ kind }) => items.filter((item) => item.kind === kind).length < stage.maxPerKind,
      );
      items.push(left[random([0, left.length - 1])]!);
    }
    const total = totalOf(items);
    if (total >= minTotal && total <= maxTotal) return items;
  }
}
