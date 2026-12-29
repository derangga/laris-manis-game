// The profit report that ends a passed shift of World 6. Loaded with branch.ts.
import { helpsAt } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { outcome } from "./progress";
import { isOver } from "./shift";
import type { Shift } from "./shift";

export type Report = NonNullable<Shift["report"]> & {
  // The total of the largest order that counts as served.
  readonly sold: Money;
  readonly cost: Money;
  readonly profit: Money;
};

// Two thirds of the sales, rounded to ten.
const costOf = (sold: Money): Money => money(Math.round((sold * 2) / 30) * 10);

export function reportOf(shift: Shift): Report | undefined {
  // Only World 6 remembers an order.
  const { largestTotal: sold, report = { misses: 0, solved: false } } = shift;
  if (sold === undefined || !isOver(shift) || outcome(shift).stars === 0) {
    return undefined;
  }
  const cost = costOf(sold);
  return { sold, cost, profit: money(sold - cost), ...report };
}

// Nenek helps with the profit as with a sum of an order, until it is right.
export const isHelpingProfit = ({ misses, solved }: Report): boolean => !solved && helpsAt(misses);
