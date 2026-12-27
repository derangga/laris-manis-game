import { money } from "./money";
import type { Money } from "./money";
import { present } from "./present";
import { createRandom } from "./random";
import { STAGES } from "./stages";
import type { Deal, ItemKind, Note, Range, Stage, StageId } from "./stages";

export type Regular = "ibu" | "kid" | "bapak";
// Who can stand at a counter: the regulars, and the customers of later worlds.
export type Look =
  | Regular
  | "ojek"
  | "koki"
  | "tante"
  | "kakek"
  | "adik"
  | "pos"
  | "guru"
  | "kribo"
  | "mempelai"
  | "pengantin"
  | "satpam"
  | "dino"
  | "lari"
  | "koper"
  | "pantai"
  | "kupon"
  | "kembar"
  | "gamer"
  | "kuat"
  | "piyama";

// The price is hidden from the players until the item is revealed.
export type Item = {
  readonly kind: ItemKind;
  readonly price: Money;
  // Pieces bought as one group, and `price` is for one. Absent: the item is one piece.
  readonly count?: number;
  // The discount on it. Only the first item of an order has one.
  readonly deal?: Deal;
  readonly revealed: boolean;
};

// One sum of an order. `item` is the position in customer.items, and on a sum the item it adds to
// the answer before.
export type Line = { readonly answer: Money } & (
  | { readonly op: "+"; readonly parts: ReadonlyArray<number>; readonly item?: number }
  | { readonly op: "×"; readonly item: number; readonly count: number; readonly price: Money }
  // Half of the price.
  | { readonly op: ":"; readonly item: number; readonly price: Money }
  // The answer is the number of pieces to pay for.
  | { readonly op: "free"; readonly item: number; readonly count: number }
);

// The trays of an order that goes in boxes of ten.
export type Packing = {
  readonly trays: ReadonlyArray<{ readonly kind: ItemKind; readonly count: number }>;
  readonly boxes: number;
  // Positions in `trays`, in the order they went in. A box closes at exactly ten.
  readonly placed: ReadonlyArray<number>;
  readonly misses: number;
};

// The one item of an order whose price is looked up on a shelf.
export type Missing = {
  // Position in customer.items.
  readonly item: number;
  // The price of one piece each.
  readonly shelf: ReadonlyArray<Pick<Item, "kind" | "price">>;
  // The scan found no price, so the shelf may be opened until the item is revealed. It stays true.
  readonly noPrice: boolean;
  readonly open: boolean;
  readonly wrong: number;
};

export type Customer = {
  readonly regular: Look;
  readonly items: ReadonlyArray<Item>;
  // packing: the boxes are filled. asking: the sums. Patience runs in both. paying: the total was
  // right. change: the money was taken and change is due. leaving: the sale is done. gaveUp:
  // patience ran out, and they leave unserved. choosing: two queues, and nobody is served yet.
  readonly phase: "choosing" | "packing" | "asking" | "paying" | "change" | "leaving" | "gaveUp";
  // The position of the sum to solve now, in linesOf(items).
  readonly line: number;
  // Wrong answers to that sum. It keeps counting after the answer is shown.
  readonly misses: number;
  // The most wrong answers to one of the sums solved before it.
  readonly worstMisses: number;
  // Wrong change, counted apart so that the change starts with three fresh tries.
  readonly changeMisses: number;
  // The note they pay with. null: they pay the exact total.
  readonly payment: Money | null;
  // Absent: nothing to pack.
  readonly packing?: Packing;
  // Absent: every price is in the computer.
  readonly missing?: Missing;
  // Comes while the shop is full.
  readonly rush?: true;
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

// Buy 2, get 1 free.
export const paidPieces = (count: number): number => count - Math.floor(count / 3);

const paidFor = ({ price, count = 1, deal }: Item): number =>
  deal === "half" ? price / 2 : price * (deal === "free" ? paidPieces(count) : count);

export const totalOf = (items: ReadonlyArray<Item>): Money =>
  money(items.reduce((sum, item) => sum + paidFor(item), 0));

const sumOf = (parts: ReadonlyArray<number>): Line => ({
  op: "+",
  parts,
  answer: money(parts.reduce((sum, part) => sum + part, 0)),
});

export function linesOf(items: ReadonlyArray<Item>): ReadonlyArray<Line> {
  if (items[0]?.deal) {
    return theDeals().lines(items);
  }
  // A group is multiplied in two steps: its full tens, then its loose pieces.
  const products = items.flatMap(({ count = 0, price }, item) =>
    [count - (count % 10), count % 10].flatMap((pieces): ReadonlyArray<Line> =>
      pieces > 0 ? [{ op: "×", item, count: pieces, price, answer: money(pieces * price) }] : [],
    ),
  );
  if (products.length === 0) {
    return [sumOf(items.map((item) => item.price))];
  }
  const lines =
    products.length === 1 ? products : [...products, sumOf(products.map((line) => line.answer))];
  // Single items beside a bundle are added one at a time.
  items.forEach(({ count, price }, item) => {
    if (count === undefined) {
      lines.push({ ...sumOf([present(lines.at(-1), "a line").answer, price]), item });
    }
  });
  return lines;
}

export const currentLine = ({ items, line }: Customer): Line =>
  present(linesOf(items)[line], "a line");

// Whether the prices that the current sum needs are known. A bundle beside single items needs
// only the price of the sum's own item, every other order needs all of them.
export function isReady(customer: Customer): boolean {
  const { items } = customer;
  const item = items.some(({ count }) => count === undefined)
    ? currentLine(customer).item
    : undefined;
  return item === undefined
    ? items.every(({ revealed }) => revealed)
    : present(items[item], "an item").revealed;
}

// From the third miss on, for a sum and for the change alike.
const shownAt = (misses: number): boolean => misses >= 3;

// The answer to the current sum.
export const isAnswerShown = (customer: Customer): boolean => shownAt(customer.misses);

// A customer counts as served only when no answer was shown.
export const isCounted = (customer: Customer): boolean =>
  !shownAt(customer.misses) && !shownAt(customer.worstMisses) && !shownAt(customer.changeMisses);

// Nenek is there from the second miss of a sum until it is right or the customer gives up, and from
// the third tray that did not fit until the boxes are full.
export const isHelping = ({ phase, misses, changeMisses, packing }: Customer): boolean =>
  (phase === "asking" && misses >= 2) ||
  (phase === "change" && changeMisses >= 2) ||
  (phase === "packing" && (packing?.misses ?? 0) >= 3);

// Only for a customer who pays with a note.
export const changeDue = ({ items, payment }: Customer): Money =>
  money(present(payment, "a payment") - totalOf(items));

export type Random = ReturnType<typeof createRandom>;

// The customer number `index` of a shift, counted from 0. A shift has no fixed number of them.
export function customerAt(stage: StageId, seed: number, index: number): Customer {
  const random = createRandom(seed, index);
  const rules: Stage = STAGES[stage];
  const market = rules.notes || rules.pieces ? MARKET : WARUNG;
  const older = rules.bundle ? theBasket().people : market;
  const people = rules.deals ? theDeals().people(stage) : older;
  const first = rules.first ?? [];
  const rush = rules.rush && index >= rules.rush.from && index <= rules.rush.to;
  return {
    // Before the order, which may start with packing instead.
    phase: "asking",
    ...pickAny(rules, random, rush),
    ...(rush && { rush }),
    regular: first[index] ?? present(people[(index - first.length) % people.length], "regular"),
    line: 0,
    misses: 0,
    worstMisses: 0,
    changeMisses: 0,
  };
}

export type Order = Pick<Customer, "items" | "payment"> &
  Partial<Pick<Customer, "phase" | "packing" | "missing">>;
export type BoxAction =
  // `tray` is the position in customer.packing.trays.
  { readonly kind: "fillBox"; readonly tray: number } | { readonly kind: "takeBack" };
export type ShelfAction =
  | { readonly kind: "openShelf" }
  | { readonly kind: "closeShelf" }
  // `item` is the position in customer.missing.shelf.
  | { readonly kind: "lookUp"; readonly item: number };
type Bread = {
  readonly pick: (stage: Extract<Stage, { pieces: object }>, random: Random) => Order;
  // What changes, or undefined when there is no such tray to move.
  readonly pack: (customer: Customer, action: BoxAction) => Partial<Customer> | undefined;
};

// bread.ts adds itself here, so that its rules are not in the first download.
let bread: Bread | undefined;
export const addBread = (rules: Bread): void => {
  bread = rules;
};
export const theBread = (): Bread => present(bread, "the bakery's rules");

type Basket = {
  readonly pick: (stage: Extract<Stage, { bundle: object }>, random: Random) => Order;
  // Who comes after the new ones.
  readonly people: ReadonlyArray<Look>;
  // What changes, or undefined when the shelf does not allow it.
  readonly look: (customer: Customer, action: ShelfAction) => Partial<Customer> | undefined;
};

// basket.ts adds itself here, as bread.ts does.
let basket: Basket | undefined;
export const addBasket = (rules: Basket): void => {
  basket = rules;
};
export const theBasket = (): Basket => present(basket, "the minimarket's rules");

type Deals = {
  readonly pick: (stage: Extract<Stage, { deals: object }>, random: Random) => Order;
  // The lines of an order whose first item has a discount.
  readonly lines: (items: ReadonlyArray<Item>) => ReadonlyArray<Line>;
  // Who comes after the new ones.
  readonly people: (stage: StageId) => ReadonlyArray<Look>;
};

// deals.ts adds itself here, as bread.ts does.
let deals: Deals | undefined;
export const addDeals = (rules: Deals): void => {
  deals = rules;
};
export const theDeals = (): Deals => present(deals, "the hypermarket's rules");

function pickAny(rules: Stage, random: Random, rush?: boolean): Order {
  if (rules.pieces) {
    return theBread().pick(rules, random);
  }
  if (rules.deals) {
    // A rush order has one normal item less.
    return theDeals().pick(rush ? { ...rules, singles: rules.singles - 1 } : rules, random);
  }
  return rules.bundle ? theBasket().pick(rules, random) : pickGoods(rules, random);
}

const pickPayment = (notes: ReadonlyArray<Note>, random: Random): Note =>
  present(notes[random([0, notes.length - 1])], "a note");

function pickGoods(stage: Extract<Stage, { items: Range }>, random: Random): Order {
  // Drawn only where there are notes, so the orders of World 1 stay what they were.
  const paid = stage.notes && pickPayment(stage.notes, random);
  const total = paid?.total ?? present(stage.total, "a total");
  return { items: pickOrder(stage, total, random), payment: paid?.note ?? null };
}

function pickOrder(
  stage: Extract<Stage, { items: Range }>,
  [minTotal, maxTotal]: Range<Money>,
  random: Random,
): Array<Item> {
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
