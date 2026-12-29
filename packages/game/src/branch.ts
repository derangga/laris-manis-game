// The orders of World 6. Loaded only with the branches, so nothing here is in the first download.
import { addBranch, totalOf } from "./customer";
import type { Item, Line, Look, Order, Random } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import type { ItemKind, Percent, Stage } from "./stages";

const PERCENTS: ReadonlyArray<Percent> = [10, 25, 50];
const CLOTHES: ReadonlyArray<ItemKind> = ["jaket", "syal"];
const EXTRAS: ReadonlyArray<ItemKind> = ["payung", "tas"];
const BOXED: ReadonlyArray<ItemKind> = ["bakpia", "kunci"];
const FULL_BOXES = [1, 3] as const;
const LOOSE = [2, 5] as const;
// The prices of these go in steps, and the others in ones.
const STEP: Partial<Record<ItemKind, number>> = {
  jaket: 10,
  syal: 10,
  batik: 10,
  payung: 2,
  tas: 2,
};

// The older customers, mixed so that a short shift has some of each world.
const PEOPLE: ReadonlyArray<Look> = [
  "satpam",
  "kupon",
  "ojek",
  "ibu",
  "pos",
  "dino",
  "kembar",
  "koki",
  "kid",
  "guru",
  "lari",
  "gamer",
  "tante",
  "bapak",
  "kribo",
  "koper",
  "kuat",
  "kakek",
  "pantai",
  "piyama",
  "adik",
];

// The smallest multiple of 50 above it, held out as notes of 100 and at most one 50.
const paymentAbove = (total: Money): Money => money(total - (total % 50) + 50);

// Each item of an order is another kind. A price is a multiple of `step`.
type Take = (kinds: ReadonlyArray<ItemKind>, step?: number) => Item;

function percentOrder(percent: Percent, take: Take): Array<Item> {
  // 25% of a multiple of 20 is whole. The steps of the clothes do for the others.
  const first = { ...take(CLOTHES, percent === 25 ? 20 : undefined), percent };
  return [first, ...Array.from({ length: percent === 50 ? 2 : 1 }, () => take(EXTRAS))];
}

function boxOrder(random: Random, take: Take): Array<Item> {
  const goods = take(BOXED);
  const count = random(FULL_BOXES) * 10 + random(LOOSE);
  return [{ ...goods, count }, take(["batik"])];
}

function pickBranch(
  { branch, prices, total: [min, max] }: Extract<Stage, { branch: string }>,
  random: Random,
): Order {
  // Drawn once, so that drawing an order again does not favour one percentage.
  const percent =
    branch === "percent"
      ? present(PERCENTS[random([0, PERCENTS.length - 1])], "a percentage")
      : undefined;
  for (;;) {
    const left = [...prices];
    const take: Take = (kinds, step) => {
      const offers = left.filter(([kind]) => kinds.includes(kind));
      const offer = present(offers[random([0, offers.length - 1])], "an item");
      left.splice(left.indexOf(offer), 1);
      const [kind, [least, most]] = offer;
      const by = step ?? STEP[kind] ?? 1;
      const price = money(random([Math.ceil(least / by), Math.floor(most / by)]) * by);
      return { kind, price, revealed: false };
    };
    const items = percent ? percentOrder(percent, take) : boxOrder(random, take);
    const total = totalOf(items);
    // A total that is a multiple of 50 would leave no change.
    if (total >= min && total <= max && total % 50 !== 0) {
      return { items, payment: paymentAbove(total) };
    }
  }
}

// The sums that bring one item to what it is worth. An item without a percentage has none.
function reduceItem({ price, percent }: Item, item: number): Array<Line> {
  if (!percent) {
    return [];
  }
  const part = money((price * percent) / 100);
  const off: Line = { op: "%", item, percent, price, answer: part };
  // With 50%, the part that comes off is the new price too.
  return percent === 50
    ? [off]
    : [off, { op: "-", item, parts: [price, part], answer: money(price - part) }];
}

// Each item is brought to what it is worth, and then added to those before it.
function linesOfBranch(items: ReadonlyArray<Item>): ReadonlyArray<Line> {
  const lines: Array<Line> = [];
  let sum = 0;
  items.forEach((one, item) => {
    const own = reduceItem(one, item);
    const worth = own.at(-1)?.answer ?? one.price;
    lines.push(...own);
    if (item > 0) {
      lines.push({ op: "+", item, parts: [sum, worth], answer: money(sum + worth) });
    }
    sum += worth;
  });
  return lines;
}

// Registers itself, so that importing this file is all a world or a test has to do.
addBranch({ pick: pickBranch, lines: linesOfBranch, people: PEOPLE });
