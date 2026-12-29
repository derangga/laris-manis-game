// The orders of World 6 and its profit report. Loaded only with the branches, so nothing here is in
// the first download.
import { addBranch, productsOf, shells, totalOf } from "./customer";
import type { Item, Line, Look, Order, Random } from "./customer";
import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import { reportOf } from "./report";
import type { ItemKind, Percent, Stage } from "./stages";

const PERCENTS: ReadonlyArray<Percent> = [10, 25, 50];
const CLOTHES: ReadonlyArray<ItemKind> = ["jaket", "syal"];
const EXTRAS: ReadonlyArray<ItemKind> = ["payung", "tas"];
const BOXED: ReadonlyArray<ItemKind> = ["bakpia", "kunci"];
const FULL_BOXES = [1, 3] as const;
const LOOSE = [2, 5] as const;
const BRACELETS = [2, 5] as const;
const OPENING_CLOTHES: ReadonlyArray<ItemKind> = ["jaket", "batik"];
// The prices of these go in steps, and the others in ones.
const STEP: Partial<Record<ItemKind, number>> = {
  jaket: 10,
  syal: 10,
  batik: 10,
  kain: 5,
  bajaj: 5,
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

// 25% of a multiple of 20 is whole. The steps of the clothes do for the others.
const takeWithPercent = (take: Take, kinds: ReadonlyArray<ItemKind>, percent: Percent): Item => ({
  ...take(kinds, percent === 25 ? 20 : undefined),
  percent,
});

function percentOrder(percent: Percent, take: Take): Array<Item> {
  const first = takeWithPercent(take, CLOTHES, percent);
  return [first, ...Array.from({ length: percent === 50 ? 2 : 1 }, () => take(EXTRAS))];
}

function boxOrder(random: Random, take: Take): Array<Item> {
  const goods = take(BOXED);
  const count = random(FULL_BOXES) * 10 + random(LOOSE);
  return [{ ...goods, count }, take(["batik"])];
}

function shellOrder(random: Random, take: Take): Array<Item> {
  const bracelets = { ...take(["gelang"]), count: random(BRACELETS) };
  return [bracelets, take(["kain"]), take(["batik"])];
}

// Full boxes only: with a percentage, or else bracelets in shells and a toy bajaj.
function openingOrder(random: Random, take: Take, percent?: Percent): Array<Item> {
  const goods = take(percent ? BOXED : ["gelang"]);
  const boxes = { ...goods, count: random(FULL_BOXES) * 10 };
  if (percent) {
    return [boxes, takeWithPercent(take, OPENING_CLOTHES, percent)];
  }
  return [boxes, take(OPENING_CLOTHES), take(["bajaj"])];
}

function orderItems(
  branch: Extract<Stage, { branch: string }>["branch"],
  random: Random,
  take: Take,
  percent?: Percent,
): Array<Item> {
  if (branch === "shells") {
    return shellOrder(random, take);
  }
  if (branch === "opening") {
    return openingOrder(random, take, percent);
  }
  return percent ? percentOrder(percent, take) : boxOrder(random, take);
}

function pickBranch(
  { branch, prices, total: [min, max] }: Extract<Stage, { branch: string }>,
  random: Random,
): Order {
  // Drawn once, so that drawing an order again favours no kind of opening and no percentage.
  const withPercent = branch === "percent" || (branch === "opening" && random([0, 1]) === 0);
  const percent = withPercent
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
      // 5 shells are 1.
      const inShells = kind === "gelang" ? { shells: shells(price * 5) } : undefined;
      return { kind, price, revealed: false, ...inShells };
    };
    const items = orderItems(branch, random, take, percent);
    const total = totalOf(items);
    // A total that is a multiple of 50 would leave no change.
    if (total >= min && total <= max && total % 50 !== 0) {
      return { items, payment: paymentAbove(total) };
    }
  }
}

// The sums that bring one item to what it is worth, none for a single item at its price.
function ownLines(one: Item, item: number): Array<Line> {
  const { price, shells, percent, count } = one;
  const lines: Array<Line> = [];
  if (shells) {
    lines.push({ op: "shells", item, shells, answer: money(shells / 5) });
  }
  if (percent) {
    const part = money((price * percent) / 100);
    lines.push({ op: "%", item, percent, price, answer: part });
    // With 50%, the part that comes off is the new price too.
    if (percent !== 50) {
      lines.push({ op: "-", item, parts: [price, part], answer: money(price - part) });
    }
  }
  if (count) {
    const products = productsOf(one, item);
    lines.push(...products);
    if (products.length > 1) {
      const parts = products.map((line) => line.answer);
      lines.push({ op: "+", item, parts, answer: money(count * price) });
    }
  }
  return lines;
}

// Each item is brought to what it is worth, and then added to those before it.
function linesOfBranch(items: ReadonlyArray<Item>): ReadonlyArray<Line> {
  const lines: Array<Line> = [];
  let sum = 0;
  items.forEach((one, item) => {
    const own = ownLines(one, item);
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
addBranch({ pick: pickBranch, lines: linesOfBranch, people: PEOPLE, report: reportOf });
